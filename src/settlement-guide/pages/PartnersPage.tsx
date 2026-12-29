// 파트너사 정산 — 수랑푸드 · 싱싱 · 장한유통 (?p= 로 한 곳을 강조)
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { Page, PageHeader } from '@foodcook/ui';
import JanghanDetail from '../components/JanghanDetail';
import PartnerCard from '../components/PartnerCard';
import SingsingCutoff from '../components/SingsingCutoff';
import { PARTNERS } from '../config/partners';

export default function PartnersPage() {
  const [params] = useSearchParams();
  const focus = params.get('p');

  useEffect(() => {
    if (focus) document.getElementById(`partner-${focus}`)?.scrollIntoView({ block: 'start' });
  }, [focus]);

  return (
    <Page>
      <PageHeader
        title="파트너사 정산"
        description="파트너사가 앱으로 판 금액에서 앱 수수료를 떼고 정산합니다. 파트너사마다 수수료율과 주의할 점이 다릅니다."
      />
      {PARTNERS.map((p) => (
        <PartnerCard key={p.id} partner={p} highlight={focus === p.id}>
          {p.id === 'singsing' && <SingsingCutoff />}
          {p.id === 'janghan' && <JanghanDetail />}
        </PartnerCard>
      ))}
    </Page>
  );
}
