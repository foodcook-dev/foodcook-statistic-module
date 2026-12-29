#!/usr/bin/env python3
"""견적서 실데이터 목업 만들기 — cook-replay 「프랜차이즈 견적서 데이터」 엑셀 → src/quote-builder/mock/*.json

실행(다운로드 파일은 복사본을 빈 폴더에 두고 읽는다):
  python3 -I scripts/build-quote-mock.py <엑셀 경로> [출력 폴더]

출력(전부 .gitignore — 사내 실데이터라 커밋하지 않고 파일로 전달한다)
  estimates.json           EstimateSummary[] (src/quote-builder/types.ts 계약 그대로)
  estimate-lines/<id>.json RawLine[] — 견적서 하나씩(전체 7MB 남짓이라 연 견적서만 읽게 나눈다)
  category-discounts.json  RawCategoryDiscount[]
  info.json                { source, baseAt, estimates, lines, discounts }

- 「비고」 칸은 내부 메모일 수 있어 넣지 않는다.
- 계약번호(uuid) · 전용카테고리사용 · 계약상품수 · 카테고리할인수 · 판매파트너수는 계약에 없어 넣지 않는다.
- 필요: openpyxl
"""

import json
import re
import sys
from collections import Counter
from datetime import date, datetime
from pathlib import Path

import openpyxl

STATUSES = {'계약-적용중', '계약-시작전', '계약-기간만료', '계약-종료일없음', '견적중(미계약)', '취소'}
TYPES = ('기본', '범용', '전용')
PRICE_METHODS = {'마진율', '할인율', '직접입력', '특별가없음'}


def rows_of(wb, name):
    it = wb[name].iter_rows(values_only=True)
    head = next(it)
    return [dict(zip(head, r)) for r in it if any(v is not None for v in r)]


def ymd(v):
    if v is None:
        return None
    if isinstance(v, (datetime, date)):
        return v.strftime('%Y-%m-%d')
    return str(v)[:10]


def iso(v):
    if isinstance(v, datetime):
        return v.isoformat(timespec='seconds')
    return str(v)


def num(v):
    """정수로 떨어지면 int, 아니면 float — JSON 을 짧게"""
    if v is None:
        return None
    f = float(v)
    return int(f) if f.is_integer() else round(f, 2)


def build(xlsx: Path, out: Path):
    wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)

    # 데이터 기준 시각 — 요약 시트 「데이터 기준」 칸(없으면 파일 이름)
    base_at = None
    for r in wb['요약'].iter_rows(values_only=True):
        if r and r[0] == '데이터 기준' and r[1]:
            base_at = str(r[1])
    if not base_at:
        m = re.search(r'\((\d{4}-\d{2}-\d{2}[ _]\d{2}[_:]\d{2}) 기준\)', xlsx.name)
        base_at = m.group(1) if m else ''

    est_rows = rows_of(wb, '견적서 목록')
    line_rows = rows_of(wb, '견적 상품')
    disc_rows = rows_of(wb, '카테고리 할인')

    estimates = []
    for e in est_rows:
        status = e['상태']
        assert status in STATUSES, f'모르는 상태: {status}'
        partners = [p.strip() for p in (e['판매파트너'] or '').split(',') if p.strip()]
        estimates.append(
            {
                'id': int(e['견적서ID']),
                'franchise': e['프랜차이즈'],
                'franchiseId': int(e['프랜차이즈ID']),
                'contractType': e['계약서양식'],
                'status': status,
                'estimatedAt': iso(e['견적작성일시']),
                'startDate': ymd(e['계약시작일']),
                'endDate': ymd(e['계약종료일']),
                'minOrder': int(e['최소주문금액(원)'] or 0),
                'lineCount': int(e['견적상품수'] or 0),
                'typeCounts': {
                    '기본': int(e['기본상품수'] or 0),
                    '범용': int(e['범용상품수'] or 0),
                    '전용': int(e['전용상품수'] or 0),
                },
                'marginSetCount': int(e['마진율지정상품수'] or 0),
                'discountSetCount': int(e['할인율지정상품수'] or 0),
                'hiddenCount': int(e['숨김상품수'] or 0),
                'noDiscountCount': int(e['할인제외상품수'] or 0),
                'avgDiscountRate': num(e['평균할인율(%)']),
                'partners': partners,
                'storeCount': int(e['소속매장수(테스트제외)'] or 0),
            }
        )

    by_est: dict[str, list] = {}
    for l in line_rows:
        t = l['상품타입']
        assert t in TYPES, f'모르는 상품타입: {t}'
        assert l['가격설정방식'] in PRICE_METHODS, f'모르는 가격설정방식: {l["가격설정방식"]}'
        by_est.setdefault(str(int(l['견적서ID'])), []).append(
            {
                'productId': int(l['상품ID']),
                'name': l['상품명'],
                'contractedName': l['계약상품명'] or '',
                'category': l['카테고리'],
                'productType': t,
                'exclusiveCategory': bool(l['전용카테고리']),
                'listPrice': int(l['기본판매가(원)'] or 0),
                'masterPurchase': int(l['기준매입단가(원)'] or 0),
                'recentPurchase': int(l['최근매입단가(원)'] or 0),
                'specialPrice': int(l['견적특별가(원)'] or 0),
                'priceMethod': l['가격설정방식'],
                'marginRate': num(l['고정마진율(%)']) or 0,
                'discountRate': num(l['고정할인율(%)']) or 0,
                'noDiscount': bool(l['할인제외']),
                'hidden': bool(l['숨김']),
                'contractPrice': None if l['계약특별가(원)'] is None else int(l['계약특별가(원)']),
                'contractApplied': bool(l['계약상품반영']),
            }
        )

    # 견적서 목록의 상품 수와 견적 상품 줄 수가 맞는지
    for e in estimates:
        got = len(by_est.get(str(e['id']), []))
        assert got == e['lineCount'], f'견적서 {e["id"]} 상품 수 불일치 {got} != {e["lineCount"]}'

    discounts = [
        {
            'estimateId': int(d['견적서ID']),
            'partner': d['판매파트너'] or '',
            'category': d['카테고리'],
            'tempCompany': d['임시사업자'] or '',
            'rate': num(d['할인율(%)']),
            'kind': d['구분'],
        }
        for d in disc_rows
    ]

    lines_dir = out / 'estimate-lines'
    lines_dir.mkdir(parents=True, exist_ok=True)
    for old in lines_dir.glob('*.json'):  # 예전 견적서 파일이 남지 않게
        old.unlink()
    dump = lambda path, v: path.write_text(
        json.dumps(v, ensure_ascii=False, separators=(',', ':')), encoding='utf-8'
    )
    dump(out / 'estimates.json', estimates)
    for eid, ls in by_est.items():
        dump(lines_dir / f'{eid}.json', ls)
    dump(out / 'category-discounts.json', discounts)
    dump(
        out / 'info.json',
        {
            'source': xlsx.name,
            'baseAt': base_at,
            'estimates': len(estimates),
            'lines': sum(len(v) for v in by_est.values()),
            'discounts': len(discounts),
        },
    )

    # 요약(보고용)
    lines = [l for ls in by_est.values() for l in ls]
    print(f'기준 {base_at}')
    print(f'견적서 {len(estimates)}건 · 상품 {len(lines)}줄 · 카테고리 할인 {len(discounts)}건')
    print('상태별', dict(Counter(e['status'] for e in estimates)))
    print('상품타입별', dict(Counter(l['productType'] for l in lines)))
    print('가격설정방식별', dict(Counter(l['priceMethod'] for l in lines)))
    print('기준매입단가 0', sum(1 for l in lines if not l['masterPurchase']))
    print('기준 · 최근 매입단가 둘 다 0', sum(1 for l in lines if not l['masterPurchase'] and not l['recentPurchase']))
    print('견적특별가 없음(0)', sum(1 for l in lines if not l['specialPrice']))
    for f in sorted(out.glob('*.json')):
        print(f'{f.name} {f.stat().st_size / 1024:,.0f} KB')
    sizes = [f.stat().st_size for f in lines_dir.glob('*.json')]
    print(f'estimate-lines/ {len(sizes)}개 · 합계 {sum(sizes) / 1024:,.0f} KB · 가장 큰 것 {max(sizes) / 1024:,.0f} KB')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit('사용법: python3 -I scripts/build-quote-mock.py <엑셀 경로> [출력 폴더]')
    root = Path(__file__).resolve().parent.parent
    build(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else root / 'src/quote-builder/mock')
