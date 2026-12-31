"""장한 마진 대시보드 목데이터 만들기 — ERP 추출 엑셀 v2.3 → src/janghan-margin/mock/*.json

실행: python3 -I scripts/build-margin-mock.py <v2.3 엑셀 경로> <v2.1 엑셀 경로> <묶음상품 엑셀 경로>
필요: openpyxl (pip install openpyxl)

- 파일 1(단가표)과 파일 3(판매 상세)만 읽는다. 파일 2는 대조용이라 쓰지 않는다.
- 판매 · 환불을 "상품 × 견적서 × 가맹/직영" 으로 다시 묶는다(김치찜 직영 규칙을 적용하려고 파일 3에서 묶는다).
- 묶음상품(BOX 등)은 ERP 매입가가 낱개 1개 값이거나 비어 있다(참치캔 2372 = 11원 등).
  묶음상품 엑셀의 "낱개 기준매입단가 × 묶음수량" 으로 매입가와 기간 매입금액을 다시 계산한다.
- rows.json · meta.json 은 집계만 담는다(매장명 · 주문번호 없음, git 에 올린다).
- orders.json 은 주문 한 줄씩(주문일 · 주문번호 · 주문 앱 · 매장명) 실데이터를 담는다.
  .gitignore 로 git 에 올리지 않고, 필요한 개발자에게 파일로 따로 전달한다(README 참고).
  주문번호는 v2.1 의 고객주문번호(26자리 숫자)를 줄 id 로 붙인다.
  v2.2 · v2.3 의 일반 주문번호(UUID)는 일부가 가려져 쓰지 않는다.
- 간선(v2.3 is_trunk = Y, 12호차(간선)): 배송일마다 간선 매출을 모아 행마다
  트럭비는 한 달 단위로 나눈다: 트럭비 % = 495,000 × 간선 횟수 ÷ 한 달 간선 매출.
  share = 행 간선 매출 × 간선 횟수 ÷ 한 달 간선 매출(= 행 간선 매출 × 트럭비 % ÷ 495,000) 와 매장별 간선 매출을 미리 계산한다.
  화면은 495,000 × share + 매장별 매출 × 간선업체 % 로 간선비를 낸다(요율은 settlement-guide/config/trunk.ts).
기준은 docs/장한마진-대시보드-기준.md 를 따른다.
"""

import datetime as dt
import json
import os
import sys
from collections import defaultdict

import openpyxl

OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'janghan-margin', 'mock')
BASE_DATE = dt.date(2026, 12, 27)
D7 = dt.date(2026, 12, 21)
# 긴 기간 = 12월(12-01 ~ 기준일). 엑셀은 11-28 부터 있지만 월 단위로 보려고 12-01 부터 쓴다(2026-12-29 결정)
D30 = dt.date(2026, 12, 1)
# 김치찜이최고야는 울산본점만 직영(사용자 확인 2026-12-28)
KIMCHI_DIRECT_STORES = {3849}
# 간선 트럭으로 가는 파트너사 — settlement-guide/config/trunk.ts 의 TRUNK_PARTNER_IDS 와 같게 둔다
TRUNK_PARTNER_IDS = {1, 2}
# 간선 배송일 바로잡기 — ERP 배송일과 실제로 간선이 나간 날이 다른 경우(담당자 확인)
# 2026-12-05(토): 12-04 밤 주문 2건이 그날 누락돼 12-09 간선으로 다시 나갔다 → 12-05 간선은 없다
# 간선 대상(장한) 상품 줄에만 적용한다 — 같은 날 싱싱 상품 줄은 ERP 배송일 그대로 둔다
TRUNK_DAY_MOVE = {'2026-12-05': '2026-12-09'}
# 간선 대상 매출 규칙(담당자 정리, 2026-12-29)
# - 배송완료 주문만 센다(배송중 · 배송준비중은 뺀다)
# - 부분환불은 취소 사유에 '★'(미출고 — 출차 안 함)가 붙은 것만 간선 매출에서 뺀다. 엑셀에 취소 사유가 없어 번호로 받는다.
#   환불 생성일 기준으로 기간에 넣고(2026-12-29 결정), 환불 생성일 당일이나 그 뒤 첫 간선 날에서 뺀다
TRUNK_DONE_STATUS = '배송완료'
# 야채(장한유통(야채)) — 시세 상품이라 판매가가 크게 바뀌는데 주문 시점 매입가가 대부분 없다(2026-12-29 결정)
# - 주문 시점 매입가가 없는 줄은 판매가의 85%(판매가 기준 마진 15%)로 매입가를 잡는다
# - 12월에 매입가 기록이 한 번도 없는 야채 상품도 우선 임의로 같은 85% 로 잡는다(2026-12-30 — SCM 매입가를 받으면 바꾼다)
VEG_PARTNER_ID = 1
VEG_COST_RATIO = 0.85
# 정산에서 빼는 특이 주문(담당자 확인 2026-12-29) — (배송일, 배송 상태)로 고른다(주문번호는 git 에 올리지 않는다)
# 12-02 배송준비중: 당일 임시상품으로 밀어넣은 주문을 12-21 에 취소해 배송준비중으로 남았다 → 판매 · 매입 · 간선 모두 뺀다
EXCLUDED_ORDERS = {('2026-12-02', '배송준비중')}
TRUNK_UNSHIPPED_REFUND_IDS = {1513, 1569, 1595}


def trunk_date(ln):
    d = day(ln['delivery_date']).isoformat()
    if ln['is_trunk'] == 'Y' and ln['partner_id'] in TRUNK_PARTNER_IDS:
        return TRUNK_DAY_MOVE.get(d, d)
    return d


def rows(ws):
    it = ws.iter_rows(values_only=True)
    head = next(it)
    return [dict(zip(head, r)) for r in it if r and r[0] is not None]


def day(v):
    return v.date() if isinstance(v, dt.datetime) else v


def order_no(v):
    """고객주문번호. 가려진 값(•••) · 빈 값은 None"""
    v = str(v or '').strip()
    return v if v and '•' not in v else None


def row_key(key):
    """화면 행 key 와 같은 모양 — libs/margin-calc.ts calcRow 의 key"""
    pid, qid, st, card = key
    return f"{pid}-{qid}-{st}-{'c' if card else 'n'}"


def sheet(wb, prefix):
    return next(ws for ws in wb.worksheets if ws.title.startswith(prefix))


def load_bundles(path):
    """묶음상품 id → 낱개 매입가 × 묶음수량 (낱개 매입가가 없으면 넣지 않는다)"""
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    out = {}
    for r in rows(sheet(wb, '데이터에 들어 있는 묶음상품')):
        if r['individual_master_cost'] and r['units_per_bundle']:
            out[r['bundle_product_id']] = {
                'cost': r['individual_master_cost'] * r['units_per_bundle'],
                'units': r['units_per_bundle'],
                'individualId': r['individual_product_id'],
                'individualCost': r['individual_master_cost'],
                'ownCost': r['bundle_master_cost'],
            }
    return out


def load_order_nos(path):
    """v2.1 고객주문번호 — 판매 줄은 주문 상품 줄 id, 환불 줄은 부분환불 id 로 찾는다"""
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    out = {}
    for ln in rows(sheet(wb, '파일 3')):
        k = ('r', ln['partial_cancel_id']) if ln['line_type'] == 'refund' else ('s', ln['order_item_id'])
        out[k] = order_no(ln['order_no'])
    return out


def main(path, order_no_path, bundle_path):
    bundles = load_bundles(bundle_path)
    order_nos = load_order_nos(order_no_path)
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rates = rows(sheet(wb, '파일 1'))
    lines = rows(sheet(wb, '파일 3'))
    excluded = [
        ln for ln in lines
        if ln['delivery_date'] and (day(ln['delivery_date']).isoformat(), ln['delivery_status']) in EXCLUDED_ORDERS
    ]
    lines = [ln for ln in lines if ln not in excluded]
    print('excluded special orders', len({ln['order_no'] for ln in excluded}), 'lines', len(excluded),
          'sales', sum(ln['sales_amount'] or 0 for ln in excluded))

    rate_by = {(r['product_id'], r['quote_id']): r for r in rates}
    ptype_by_pid = {}
    for r in rates:
        ptype_by_pid.setdefault(r['product_id'], r['product_type'])

    def store_type(ln):
        if ln['brand'] == '김치찜이최고야':
            return 'direct' if ln['store_id'] in KIMCHI_DIRECT_STORES else 'franchise'
        return ln['store_type'] or 'unknown'

    agg = defaultdict(lambda: defaultdict(int))
    apps = defaultdict(lambda: defaultdict(int))
    info = {}
    orders = defaultdict(list)
    # 간선 — 배송일 → 간선 전체 매출, 행 → {7 · 30: {배송일: 매출}, 매장: 매출, 수량}
    trunk_day = defaultdict(int)
    trunk_day_store = defaultdict(lambda: defaultdict(int))
    trunk_row = defaultdict(lambda: {s: {'day': defaultdict(int), 'store': defaultdict(int), 'qty': 0} for s in ('7', '30')})
    def is_trunk_line(ln):
        return (
            ln['is_trunk'] == 'Y'
            and ln['partner_id'] in TRUNK_PARTNER_IDS
            and ln['delivery_date']
            and ln['delivery_status'] == TRUNK_DONE_STATUS
        )

    def row_key_of(ln):
        # 밥풀떼기는 카드결제 가능 매장의 기본요율이 달라 카드결제 여부까지 나눈다
        return (ln['product_id'], ln['quote_id'], store_type(ln), ln['card_payment'] == 'Y')

    def in_period(ln):
        return D30 <= day(ln['base_date']) <= BASE_DATE

    # 12월에 주문 시점 매입가 기록이 한 번이라도 있는 야채 상품 — 없는 상품도 추정하되 1개 값은 견적서 매입가를 쓰지 않는다
    veg_known = {
        ln['product_id'] for ln in lines
        if ln['partner_id'] == VEG_PARTNER_ID and ln['line_type'] != 'refund' and ln['unit_cost'] and in_period(ln)
    }

    def veg_mode(ln):
        """야채 줄의 매입가 방식 — 'actual' 주문 시점 · 'estimate' 판매가 × 85%, 야채가 아니면 None"""
        if ln['partner_id'] != VEG_PARTNER_ID:
            return None
        return 'actual' if ln['unit_cost'] else 'estimate'

    def line_cost(ln):
        """주문 줄 1개당 매입가 — 묶음 낱개 × 수량 · 야채 추정 · 주문 시점(없으면 현재)"""
        bundle = bundles.get(ln['product_id'])
        if bundle:
            return bundle['cost']  # 주문 시점 매입가도 낱개 값이 복사돼 있어 쓰지 않는다
        mode = veg_mode(ln)
        if mode == 'estimate':
            return round((ln['unit_price'] or 0) * VEG_COST_RATIO) or None
        return ln['unit_cost'] or ln['current_unit_cost'] or None

    for ln in lines:
        d = day(ln['base_date'])
        if not (D30 <= d <= BASE_DATE):
            continue
        key = row_key_of(ln)
        a = agg[key]
        info.setdefault(key, ln)
        in7 = d >= D7
        bundle = bundles.get(ln['product_id'])
        order_cost = line_cost(ln)
        orders[row_key(key)].append(
            {
                'type': 'refund' if ln['line_type'] == 'refund' else 'sale',
                # 판매 줄 = 주문 상품 줄 id, 환불 줄 = 부분환불 id
                'id': f"r{ln['partial_cancel_id']}" if ln['line_type'] == 'refund' else f"s{ln['order_item_id']}",
                'date': day(ln['order_date']).isoformat(),
                'refundDate': day(ln['refund_date']).isoformat() if ln['refund_date'] else None,
                'orderNo': order_nos.get(('r', ln['partial_cancel_id']) if ln['line_type'] == 'refund' else ('s', ln['order_item_id'])),
                'app': ln['order_app'],
                'storeId': ln['store_id'],
                'storeName': ln['store_name'],
                'qty': ln['qty'] or 0,
                'unitPrice': ln['unit_price'],
                'sales': ln['sales_amount'] or 0,
                'refundQty': ln['refund_qty'] or 0,
                'refund': ln['refund_amount'] or 0,
                'unitCost': order_cost,
                'deliveryDate': trunk_date(ln) if ln['delivery_date'] else None,
                'driver': ln['driver'],
                'trunk': ln['is_trunk'] == 'Y',
            }
        )
        if ln['line_type'] == 'refund':
            amt = ln['refund_amount'] or 0
            a['r30'] += amt
            if in7:
                a['r7'] += amt
            continue
        qty = ln['qty'] or 0
        sales = ln['sales_amount'] or 0
        if is_trunk_line(ln):
            dd = trunk_date(ln)
            trunk_day[dd] += sales
            trunk_day_store[dd][ln['store_id']] += sales
            for suffix, on in (('30', True), ('7', in7)):
                if on:
                    t = trunk_row[key][suffix]
                    t['day'][dd] += sales
                    t['store'][ln['store_id']] += sales
                    t['qty'] += qty
        mode = veg_mode(ln)
        apps[key][ln['order_app'] or '앱 모름'] += sales  # 12월 주문 앱별 판매금액
        for suffix, on in (('30', True), ('7', in7)):
            if not on:
                continue
            a['q' + suffix] += qty
            a['s' + suffix] += sales
            if mode == 'estimate':
                a['c' + suffix] += sales * VEG_COST_RATIO  # 판매금액 × 85%
                a['es' + suffix] += qty  # 판매가로 매입가를 추정한 수량
                continue
            unit = line_cost(ln) or 0
            if unit:
                a['c' + suffix] += unit * qty
                if not ln['unit_cost'] and not bundle:
                    a['fb' + suffix] += qty  # 주문 시점 매입가가 없어 현재 매입가로 채운 수량
            else:
                a['nc' + suffix] += qty  # 매입가를 전혀 모르는 수량

    # ★ 부분환불(미출고) — 환불 생성일이 기간 안이면 간선 매출에서 뺀다.
    # 간선 날짜는 환불 생성일 당일이나 그 뒤 첫 간선 날(없으면 마지막 간선 날)에 붙인다
    unshipped = 0
    trip_days = sorted(trunk_day)
    for ln in lines:
        if ln['line_type'] != 'refund' or ln['partial_cancel_id'] not in TRUNK_UNSHIPPED_REFUND_IDS:
            continue
        od = day(ln['refund_date'])
        if not (D30 <= od <= BASE_DATE) or not is_trunk_line(ln):
            continue
        dd = next((x for x in trip_days if x >= od.isoformat()), trip_days[-1])
        key, amt = row_key_of(ln), ln['refund_amount'] or 0
        trunk_day[dd] -= amt
        trunk_day_store[dd][ln['store_id']] -= amt
        for suffix, on in (('30', True), ('7', od >= D7)):
            if on:
                t = trunk_row[key][suffix]
                t['day'][dd] -= amt
                t['store'][ln['store_id']] -= amt
                t['qty'] -= ln['refund_qty'] or 0
        unshipped += amt

    out = []
    for (pid, qid, st, card), a in agg.items():
        ln = info[(pid, qid, st, card)]
        rate = rate_by.get((pid, qid))
        q30 = a['q30']
        avg_price = round(a['s30'] / q30) if q30 else None
        unit_cost = rate['unit_cost'] if rate and rate['unit_cost'] else None
        cost_source = rate['cost_source'] if rate else 'none'
        if unit_cost is None and a['c30'] and q30 - a['nc30'] > 0:
            unit_cost = round(a['c30'] / (q30 - a['nc30']))
            cost_source = 'order_avg'  # 매장 견적서에 없는 상품 — 단가표 줄이 없어 주문의 실제 매입가를 쓴다
        bundle = bundles.get(pid)
        if bundle:
            unit_cost = bundle['cost']
            cost_source = 'bundle'
        if ln['partner_id'] == VEG_PARTNER_ID and pid not in veg_known:
            # 매입가 기록이 없는 야채 — 견적서 매입가는 시세와 맞지 않아 쓰지 않고, 우선 임의로 12월 평균 판매가 × 85%
            unit_cost = round(avg_price * VEG_COST_RATIO) if avg_price else None
            cost_source = 'veg_estimate' if unit_cost else 'none'
        elif ln['partner_id'] == VEG_PARTNER_ID and unit_cost is None and avg_price:
            # 매입가 기록은 있지만 견적서 매입가가 빈 야채 — 1개 값도 12월 평균 판매가 × 85% 로 잡는다
            unit_cost, cost_source = round(avg_price * VEG_COST_RATIO), 'veg_estimate'
        trunk = {}
        if (pid, qid, st, card) in trunk_row:
            for suffix, t in trunk_row[(pid, qid, st, card)].items():
                if t['qty'] or t['store']:
                    trunk['tr' + suffix] = {
                        'share': round(sum(t['day'].values()) * len(trunk_day) / sum(trunk_day.values()), 6),
                        'qty': t['qty'],
                        'sales': {str(k): v for k, v in sorted(t['store'].items())},
                    }
        out.append(
            {
                'productId': pid,
                'name': (rate or ln)['product_name'],
                'brand': ln['brand'],
                'quoteId': qid,
                'quoteName': ln['franchise_name'],
                'storeType': st,
                'cardPayment': card,
                'partnerId': ln['partner_id'],
                'partnerName': ln['partner_name'],
                'taxType': 'taxable' if ln['tax_type'] == '과세' else 'exempt',
                'productType': (rate['product_type'] if rate else ptype_by_pid.get(pid)) or '기본',
                'inQuote': rate is not None,
                'salePrice': (rate['sale_price'] if rate else None),
                'avgPrice30': avg_price,
                'priceSetting': rate['price_setting'] if rate else None,
                'unitCost': unit_cost,
                'costSource': cost_source,
                'bundle': bundle,
                'validFrom': day(rate['valid_from']).isoformat() if rate and rate['valid_from'] else None,
                **{k: round(a[k]) for k in ('q7', 's7', 'r7', 'c7', 'nc7', 'fb7', 'es7', 'q30', 's30', 'r30', 'c30', 'nc30', 'fb30', 'es30')},
                'app30': dict(apps[(pid, qid, st, card)]),
                'tr7': trunk.get('tr7'),
                'tr30': trunk.get('tr30'),
            }
        )
    out.sort(key=lambda r: (r['brand'], r['name'], r['quoteId'], r['storeType'], r['cardPayment']))

    in_period = [ln for ln in lines if D30 <= day(ln['base_date']) <= BASE_DATE]
    sale_lines = [ln for ln in in_period if ln['line_type'] != 'refund']
    ref_lines = [ln for ln in in_period if ln['line_type'] == 'refund']
    meta = {
        'baseDate': BASE_DATE.isoformat(),
        'period7': [D7.isoformat(), BASE_DATE.isoformat()],
        'period30': [D30.isoformat(), BASE_DATE.isoformat()],
        'dumpedAt': '2026-12-28 09:09',
        'source': 'ERP 추출 v2.3 (판매=주문 생성일, 환불=부분환불 생성일, 주문 앱 · 간선 여부, 주문번호=v2.1 고객주문번호)',
        'sourceLines': {'sale': len(sale_lines), 'refund': len(ref_lines), 'quoteRows': len(rates)},
        # 원천 합계 — 목데이터가 엑셀과 같은지 대조할 때 쓴다
        'totals': {
            'sales30': sum(ln['sales_amount'] or 0 for ln in sale_lines),
            'qty30': sum(ln['qty'] or 0 for ln in sale_lines),
            'refund30': sum(ln['refund_amount'] or 0 for ln in ref_lines),
            'sales7': sum(ln['sales_amount'] or 0 for ln in sale_lines if day(ln['base_date']) >= D7),
            'refund7': sum(ln['refund_amount'] or 0 for ln in ref_lines if day(ln['base_date']) >= D7),
        },
        # 간선 — 배송일마다 매장 id → 간선 매출(장한 · 장한 야채, 매장 이름 없음). 간선이 나간 날 = 이 날짜 수
        'trunk': {
            'days': [
                {'date': d, 'sales': {str(k): v for k, v in sorted(trunk_day_store[d].items())}}
                for d in sorted(trunk_day)
            ],
        },
    }
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'rows.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(OUT, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    for lst in orders.values():
        lst.sort(key=lambda o: (o['refundDate'] or o['date'], o['orderNo'] or ''), reverse=True)
    with open(os.path.join(OUT, 'orders.json'), 'w', encoding='utf-8') as f:
        json.dump(
            {'baseDate': BASE_DATE.isoformat(), 'source': meta['source'], 'orders': orders},
            f,
            ensure_ascii=False,
            separators=(',', ':'),
        )
    print('orders.json lines', sum(len(v) for v in orders.values()), '(git 에 올리지 않음)')
    check = {k: sum(r[k] for r in out) for k in ('s30', 'q30', 'r30', 's7', 'r7')}
    print('rows', len(out), 'meta', meta['totals'], 'rows sum', check)
    print('unshipped refund', unshipped, 'trunk days', len(trunk_day), 'trunk sales', sum(trunk_day.values()),
          'share sum(=days)', round(sum(r['tr30']['share'] for r in out if r['tr30']), 4),
          'missing order no', sum(1 for v in orders.values() for o in v if not o['orderNo']))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3])
