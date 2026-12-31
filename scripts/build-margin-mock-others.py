"""장한 마진 대시보드 — 「수수료 없는 매장」(정산 대상 외) 목데이터 만들기
ERP 추출 엑셀(정산 대상 외 매장 판, v2.3 형식) → src/janghan-margin/mock/others-*.json

실행: python3 -I scripts/build-margin-mock-others.py <정산 대상 외 엑셀 경로>
필요: openpyxl

- 매출장려금 · 물류수수료 · 정성유통 정산이 있는 50개 견적서 매장(v2.3, build-margin-mock.py)을 뺀 나머지 매장에
  장한유통(파트너 1 · 2)이 판 데이터다. 기간 12-01 ~ 12-27(엑셀이 이미 이 기간만 담고 있다).
- 한 줄 = 상품 × 묶음 — 견적서(계약 프랜차이즈 · 정성유통 공통 견적서) 또는 특별단가 사업자 또는 「식자재쿡」.
  행 key 는 `n:` 로 시작해 수수료 있는 매장 행(build-margin-mock.py)과 겹치지 않는다.
- 판매사업자 유형(customerType — 화면 「판매사업자」)
  - contract 계약 프랜차이즈(정산 없음) · general 식자재쿡(견적서 없는 일반 사업자 · 기관 거래처 포함)
  - jangsung 정성유통 — 정성유통 공통 견적서(#320, 민지슈퍼 외) 매장 · 부들파이터(#293) · 엔츠노래타운(#270) · 에스에이치(#321). 정성유통 장려금 2% 대상
  - app_buyer 앱 매입 거래처 — 우리 앱으로 매입하는 거래처 2곳(매장 id 로만 지정). 합계에는 넣고 따로 표시한다
- 1개당 기준 판매가: 특별단가가 있으면 특별단가, 없으면 최저가(엑셀 price_source_price — 지금 설정 기준). 기간 합계는 실제 판매금액.
- 매입가: 주문 시점 → 묶음상품 낱개 × 묶음수량 → 현재 매입가. 판매가 × 85% 는 야채(파트너 1)만(build-margin-mock.py 와 같은 규칙).
- rows · meta 에는 매장명 · 주문번호를 넣지 않는다(특별단가 사업자는 id 만). orders 에는 넣는다(git 제외).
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
D30 = dt.date(2026, 12, 1)
VEG_PARTNER_ID = 1
VEG_COST_RATIO = 0.85
TRUNK_PARTNER_IDS = {1, 2}
TRUNK_DONE_STATUS = '배송완료'
# 정성유통 — 공통 견적서(#320) 매장 · 부들파이터(#293)(2026-12-30 확인) · 엔츠노래타운(#270)(2026-12-31 확인) · 에스에이치(#321)(2026-12-31 확인). 정성유통 장려금 2% 대상
JANGSUNG_COMMON_QUOTE = 320
JANGSUNG_COMMON_BRAND = '정성유통 공통 견적서'
JANGSUNG_QUOTES = {320, 293, 270, 321}
# 앱 매입 거래처 — 우리 앱으로 매입하는 거래처(2026-12-30 확인). 매장 id
APP_BUYER_STORES = {4783, 6538}
GENERAL_BRAND = '식자재쿡'


def day(v):
    return v.date() if isinstance(v, dt.datetime) else v


def sheet(wb, prefix):
    return next(ws for ws in wb.worksheets if ws.title.startswith(prefix))


def rows(ws):
    it = ws.iter_rows(values_only=True)
    head = next(it)
    return [dict(zip(head, r)) for r in it if r and r[0] is not None]


def common_brand(store_name):
    """정성유통 공통 견적서 매장 → 브랜드 이름. 끝이 '…점' 인 지점명을 뗀다 — 예) 'OO우동 울산대점' → 'OO우동'"""
    parts = (store_name or '').split()
    if len(parts) > 1 and parts[-1].endswith('점'):
        parts = parts[:-1]
    return ' '.join(parts) or JANGSUNG_COMMON_BRAND


def customer_type(ln):
    if ln['store_id'] in APP_BUYER_STORES:
        return 'app_buyer'
    if ln['quote_id'] in JANGSUNG_QUOTES:
        return 'jangsung'
    if ln['quote_id'] is None:
        return 'general'
    return 'contract'


def main(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rates = rows(sheet(wb, '파일 1'))
    lines = [ln for ln in rows(sheet(wb, '파일 3')) if D30 <= day(ln['base_date']) <= BASE_DATE]
    bundles = {}
    for r in rows(sheet(wb, '묶음상품')):
        if r['individual_master_cost'] and r['units_per_bundle']:
            bundles[r['bundle_product_id']] = {
                'cost': r['individual_master_cost'] * r['units_per_bundle'],
                'units': r['units_per_bundle'],
                'individualId': r['individual_product_id'],
                'individualCost': r['individual_master_cost'],
                'ownCost': r['bundle_master_cost'],
            }

    # 단가표 — 견적서 줄 (상품, 견적서) · 특별단가 줄 (상품, 사업자) · 일반 줄 (상품)
    rate_quote, rate_special, rate_base = {}, {}, {}
    ptype_by_pid = {}
    for r in rates:
        ptype_by_pid.setdefault(r['product_id'], r['product_type'])
        if r['quote_id'] is not None:
            rate_quote[(r['product_id'], r['quote_id'])] = r
        elif r['price_source'] == '특별단가' and r['business_id'] is not None:
            rate_special[(r['product_id'], r['business_id'])] = r
        else:
            rate_base.setdefault(r['product_id'], r)

    def group_of(ln):
        """(상품, 견적서 id 또는 0, 특별단가 사업자 id 또는 0, 판매사업자 유형, 매장 id 또는 0)
        정성유통 공통 견적서는 견적서 하나를 여러 프랜차이즈가 같이 써서, 매장(프랜차이즈)마다 나눈다"""
        ct = customer_type(ln)
        biz = ln['business_id'] if ln['price_source'] == '특별단가' and ln['quote_id'] is None else 0
        sid = ln['store_id'] if ln['quote_id'] == JANGSUNG_COMMON_QUOTE else 0
        return (ln['product_id'], ln['quote_id'] or 0, biz or 0, ct, sid)

    def row_key(g):
        pid, qid, biz, ct, sid = g
        return f'n:{pid}-{qid}-{biz}-{ct}' + (f'-s{sid}' if sid else '')

    # 12월에 주문 시점 매입가 기록이 한 번이라도 있는 야채 상품 — 없는 상품은 1개 값을 견적서 매입가 대신 평균 판매가 × 85%
    veg_known = {
        ln['product_id'] for ln in lines
        if ln['partner_id'] == VEG_PARTNER_ID and ln['line_type'] != 'refund' and ln['unit_cost']
    }

    def veg_mode(ln):
        if ln['partner_id'] != VEG_PARTNER_ID:
            return None
        return 'actual' if ln['unit_cost'] else 'estimate'

    def line_cost(ln):
        bundle = bundles.get(ln['product_id'])
        if bundle:
            return bundle['cost']
        if veg_mode(ln) == 'estimate':
            return round((ln['unit_price'] or 0) * VEG_COST_RATIO) or None
        return ln['unit_cost'] or ln['current_unit_cost'] or None

    agg = defaultdict(lambda: defaultdict(int))
    apps = defaultdict(lambda: defaultdict(int))
    info = {}
    latest = {}  # 그룹 → 가장 늦은 판매 줄(1개당 기준가)
    orders = defaultdict(list)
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

    for ln in lines:
        d = day(ln['base_date'])
        g = group_of(ln)
        a = agg[g]
        info.setdefault(g, ln)
        in7 = d >= D7
        sale = ln['line_type'] != 'refund'
        orders[row_key(g)].append(
            {
                'type': 'sale' if sale else 'refund',
                'id': f"s{ln['order_item_id']}" if sale else f"r{ln['partial_cancel_id']}",
                'date': day(ln['order_date']).isoformat(),
                'refundDate': day(ln['refund_date']).isoformat() if ln['refund_date'] else None,
                # 정산 대상 외 엑셀은 일반 주문번호(UUID)만 있다 — 가려진 값(•)은 비운다
                'orderNo': ln['order_no'] if ln['order_no'] and '•' not in str(ln['order_no']) else None,
                'app': ln['order_app'],
                'storeId': ln['store_id'],
                'storeName': ln['store_name'],
                'qty': ln['qty'] or 0,
                'unitPrice': ln['unit_price'],
                'sales': ln['sales_amount'] or 0,
                'refundQty': ln['refund_qty'] or 0,
                'refund': ln['refund_amount'] or 0,
                'unitCost': line_cost(ln) if sale else None,
                'deliveryDate': day(ln['delivery_date']).isoformat() if ln['delivery_date'] else None,
                'driver': ln['driver'],
                'trunk': ln['is_trunk'] == 'Y',
            }
        )
        if not sale:
            amt = ln['refund_amount'] or 0
            a['r30'] += amt
            if in7:
                a['r7'] += amt
            continue
        if g not in latest or day(ln['order_date']) >= day(latest[g]['order_date']):
            latest[g] = ln
        qty = ln['qty'] or 0
        sales = ln['sales_amount'] or 0
        if is_trunk_line(ln):
            dd = day(ln['delivery_date']).isoformat()
            trunk_day[dd] += sales
            trunk_day_store[dd][ln['store_id']] += sales
            for suffix, on in (('30', True), ('7', in7)):
                if on:
                    t = trunk_row[g][suffix]
                    t['day'][dd] += sales
                    t['store'][ln['store_id']] += sales
                    t['qty'] += qty
        mode = veg_mode(ln)
        bundle = bundles.get(ln['product_id'])
        apps[g][ln['order_app'] or '앱 모름'] += sales  # 12월 주문 앱별 판매금액
        for suffix, on in (('30', True), ('7', in7)):
            if not on:
                continue
            a['q' + suffix] += qty
            a['s' + suffix] += sales
            if mode == 'estimate' and not bundle:
                a['c' + suffix] += sales * VEG_COST_RATIO
                a['es' + suffix] += qty
                continue
            unit = line_cost(ln) or 0
            if unit:
                a['c' + suffix] += unit * qty
                if not ln['unit_cost'] and not bundle:
                    a['fb' + suffix] += qty
            else:
                a['nc' + suffix] += qty

    out = []
    trips = len(trunk_day)
    trunk_total = sum(trunk_day.values())
    for g, a in agg.items():
        pid, qid, biz, ct, sid = g
        ln = info[g]
        last = latest.get(g)
        q30 = a['q30']
        avg_price = round(a['s30'] / q30) if q30 else None
        rate = rate_quote.get((pid, qid)) if qid else (rate_special.get((pid, biz)) if biz else rate_base.get(pid))
        unit_cost = rate['unit_cost'] if rate and rate['unit_cost'] else None
        cost_source = rate['cost_source'] if rate and rate['unit_cost'] else 'none'
        if unit_cost is None and a['c30'] and q30 - a['nc30'] > 0:
            unit_cost = round(a['c30'] / (q30 - a['nc30']))
            cost_source = 'order_avg'
        bundle = bundles.get(pid)
        if bundle:
            unit_cost, cost_source = bundle['cost'], 'bundle'
        if ln['partner_id'] == VEG_PARTNER_ID and pid not in veg_known:
            unit_cost = round(avg_price * VEG_COST_RATIO) if avg_price else None
            cost_source = 'veg_estimate' if unit_cost else 'none'
        elif ln['partner_id'] == VEG_PARTNER_ID and unit_cost is None and avg_price:
            unit_cost, cost_source = round(avg_price * VEG_COST_RATIO), 'veg_estimate'
        # 1개당 기준 판매가 — 특별단가 사업자면 특별단가, 아니면 최저가(지금 설정)
        if biz and last and last['special_price']:
            sale_price, price_source = last['special_price'], '특별단가'
        elif last:
            sale_price, price_source = last['price_source_price'], last['price_source']
        else:
            sale_price, price_source = None, None
        if ct == 'general':
            brand, quote_name = GENERAL_BRAND, (f'특별단가 사업자 #{biz}' if biz else '식자재쿡(견적서 없음)')
        elif qid == JANGSUNG_COMMON_QUOTE:
            # 공통 견적서 안 프랜차이즈 — 매장명에서 지점명을 뗀 이름을 브랜드로 쓴다(코드에 매장명을 적지 않는다)
            brand, quote_name = common_brand(ln['store_name']), ln['franchise_name']
        else:
            brand, quote_name = ln['brand'], ln['franchise_name']
        trunk = {}
        if g in trunk_row:
            for suffix, t in trunk_row[g].items():
                if t['qty'] or t['store']:
                    trunk['tr' + suffix] = {
                        # 이 데이터만의 트럭비 몫 — 화면은 수수료 있는 매장과 합친 한 달 간선 매출로 다시 계산한다
                        'share': round(sum(t['day'].values()) * trips / trunk_total, 6) if trunk_total else 0,
                        'qty': t['qty'],
                        'sales': {str(k): v for k, v in sorted(t['store'].items())},
                    }
        out.append(
            {
                'rowKey': row_key(g),
                # 정성유통 브랜드는 정성유통 장려금 2% 를 장한이 내므로 수수료 있는 매장으로 본다(2026-12-31 사용자 확인)
                'segment': 'fee' if ct == 'jangsung' else 'nofee',
                'customerType': ct,
                'priceSource': price_source,
                'specialBusinessId': biz or None,
                # 정성유통 공통 견적서 — 정산 규칙은 견적서로 찾는다(브랜드가 매장마다 달라서)
                'settleQuoteBrand': JANGSUNG_COMMON_BRAND if qid == JANGSUNG_COMMON_QUOTE else None,
                'productId': pid,
                'name': ln['product_name'],
                'brand': brand,
                'quoteId': qid,
                'quoteName': quote_name,
                'storeType': 'unknown',
                'cardPayment': False,
                'partnerId': ln['partner_id'],
                'partnerName': ln['partner_name'],
                'taxType': 'taxable' if ln['tax_type'] == '과세' else 'exempt',
                'productType': (rate['product_type'] if rate and rate['product_type'] else ptype_by_pid.get(pid)) or '기본',
                'inQuote': sale_price is not None,
                'salePrice': sale_price,
                'avgPrice30': avg_price,
                'priceSetting': rate['price_setting'] if rate else None,
                'unitCost': unit_cost,
                'costSource': cost_source,
                'bundle': bundle,
                'validFrom': day(rate['valid_from']).isoformat() if rate and rate['valid_from'] else None,
                **{k: round(a[k]) for k in ('q7', 's7', 'r7', 'c7', 'nc7', 'fb7', 'es7', 'q30', 's30', 'r30', 'c30', 'nc30', 'fb30', 'es30')},
                'app30': dict(apps[g]),
                'tr7': trunk.get('tr7'),
                'tr30': trunk.get('tr30'),
            }
        )
    out.sort(key=lambda r: (r['customerType'], r['brand'], r['name'], r['quoteId'], r['specialBusinessId'] or 0))

    sale_lines = [ln for ln in lines if ln['line_type'] != 'refund']
    ref_lines = [ln for ln in lines if ln['line_type'] == 'refund']
    meta = {
        'baseDate': BASE_DATE.isoformat(),
        'period7': [D7.isoformat(), BASE_DATE.isoformat()],
        'period30': [D30.isoformat(), BASE_DATE.isoformat()],
        'dumpedAt': '2026-12-28 09:09',
        'source': 'ERP 추출 정산 대상 외 매장 판(v2.3 형식 · 12월, 결과물 20261230-142613-4daf35)',
        'sourceLines': {'sale': len(sale_lines), 'refund': len(ref_lines), 'quoteRows': len(rates)},
        'totals': {
            'sales30': sum(ln['sales_amount'] or 0 for ln in sale_lines),
            'qty30': sum(ln['qty'] or 0 for ln in sale_lines),
            'refund30': sum(ln['refund_amount'] or 0 for ln in ref_lines),
            'sales7': sum(ln['sales_amount'] or 0 for ln in sale_lines if day(ln['base_date']) >= D7),
            'refund7': sum(ln['refund_amount'] or 0 for ln in ref_lines if day(ln['base_date']) >= D7),
        },
        'trunk': {
            'days': [
                {'date': d, 'sales': {str(k): v for k, v in sorted(trunk_day_store[d].items())}}
                for d in sorted(trunk_day)
            ],
        },
    }
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(OUT, 'others-rows.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    with open(os.path.join(OUT, 'others-meta.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)
    for lst in orders.values():
        lst.sort(key=lambda o: (o['refundDate'] or o['date'], o['orderNo'] or ''), reverse=True)
    with open(os.path.join(OUT, 'others-orders.json'), 'w', encoding='utf-8') as f:
        json.dump({'baseDate': BASE_DATE.isoformat(), 'source': meta['source'], 'orders': orders}, f, ensure_ascii=False, separators=(',', ':'))
    sums = {k: sum(r[k] for r in out) for k in ('s30', 'q30', 'r30', 's7', 'r7')}
    print('rows', len(out), 'meta', meta['totals'], 'rows sum', sums)
    print('customerType', {ct: sum(r['s30'] for r in out if r['customerType'] == ct) for ct in ('contract', 'general', 'jangsung', 'app_buyer')})
    print('trunk days', len(trunk_day), 'trunk sales', trunk_total, 'orders lines', sum(len(v) for v in orders.values()))


if __name__ == '__main__':
    main(sys.argv[1])
