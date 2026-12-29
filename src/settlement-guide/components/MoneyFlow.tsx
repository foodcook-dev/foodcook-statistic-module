// 돈이 어떻게 흐르나 — 정산 종류마다 상자 → 화살표 한 줄
import { Fragment } from 'react';
import { Link } from 'react-router';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Card, CardHeader, Chip, type Tone } from '@foodcook/ui';

interface Flow {
  title: string;
  tone: Tone;
  steps: { who: string; what: string }[];
  when: string;
  to: string;
  /** 흐름 아래 한 줄 — 예외 · 덧붙임 */
  note?: string;
}

const FLOWS: Flow[] = [
  {
    title: '파트너사 정산',
    tone: 'info',
    steps: [
      { who: '매장', what: '앱으로 주문 · 결제' },
      { who: '쿡', what: '앱 수수료 · 물류수수료(장한유통)를 뗌' },
      { who: '파트너사', what: '판매금액에서 수수료를 빼고 쿡에게 받음' },
    ],
    when: '수랑푸드 · 싱싱 · 장한유통',
    to: '/partners',
  },
  {
    title: '물류수수료',
    tone: 'warning',
    steps: [
      { who: '가맹점', what: 'PB(전용) 상품 주문' },
      { who: '장한유통', what: '물류수수료를 쿡에 줌' },
      { who: '쿡', what: '매출장려금과 합침' },
      { who: '프랜차이즈 본사', what: '쿡에게 받음' },
    ],
    when: '(장한유통) 수국칼 · 박만석 · 김치찜이최고야',
    to: '/partners?p=janghan',
  },
  {
    title: '매출장려금',
    tone: 'success',
    steps: [
      { who: '프랜차이즈 매장', what: 'NB(범용) 상품 주문' },
      { who: '쿡', what: '매출 × 기본요율 계산' },
      { who: '프랜차이즈 본사', what: '쿡에게 매월 25일 받음' },
    ],
    when: '상상짬뽕 · 현풍 닭칼국수 · 화반 등',
    to: '/incentive',
  },
  {
    title: '정성유통 브랜드 정산',
    tone: 'pending',
    steps: [
      { who: '프랜차이즈 매장', what: 'PB · NB 상품 주문' },
      {
        who: '장한유통',
        what: 'PB: 장한 마진만 빼고 나머지 전부를 줌\nNB: 판매금액의 브랜드별 %만큼 줌',
      },
      { who: '프랜차이즈 본사', what: '장한에게 바로 받음' },
    ],
    when: '정성유통 브랜드 — 오사카멘치 · 안주일체 등',
    to: '/jangsung',
  },
];

export default function MoneyFlow() {
  return (
    <Card>
      <CardHeader
        title="돈이 어떻게 흐르나"
        subtitle="정산은 네 가지입니다. 줄을 누르면 자세한 설명으로 갑니다."
      />
      <ul className="flex flex-col gap-3">
        {FLOWS.map((f) => (
          <li key={f.title}>
            <Link
              to={f.to}
              className="border-line-subtle hover:bg-row-hover flex flex-col gap-2 rounded-md border p-3"
            >
              <span className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <span className="flex shrink-0 flex-col gap-1 lg:w-44">
                  <Chip tone={f.tone} size="lg" className="self-start">
                    {f.title}
                  </Chip>
                  <span className="t-caption-12 text-fg-muted">{f.when}</span>
                </span>
                <span className="flex flex-col items-stretch gap-1 lg:flex-1 lg:flex-row lg:items-center lg:gap-2">
                  {f.steps.map((s, i) => (
                    <Fragment key={i}>
                      {i > 0 && (
                        <>
                          <ArrowRight
                            size={16}
                            className="text-fg-subtle hidden shrink-0 lg:block"
                            aria-hidden
                          />
                          <ArrowDown
                            size={14}
                            className="text-fg-subtle self-center lg:hidden"
                            aria-hidden
                          />
                        </>
                      )}
                      <span className="bg-subtle flex flex-col rounded-sm px-3 py-2 lg:flex-1">
                        <span className="t-body-14 text-fg-strong font-semibold">{s.who}</span>
                        <span className="t-body-13 text-fg-muted whitespace-pre-line">
                          {s.what}
                        </span>
                      </span>
                    </Fragment>
                  ))}
                </span>
              </span>
              {f.note && <span className="t-caption-12 text-fg-muted lg:pl-48">{f.note}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
