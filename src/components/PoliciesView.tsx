import { useCallback, useEffect, useState } from 'react';
import { Banknote, FileCheck2, Loader2, Quote, ShieldCheck, XCircle } from 'lucide-react';
import type { Claim, Policy } from '@/types';
import { formatMoney } from '@/data';
import { Badge, Button, Card, EmptyState } from './ui';
import { cn } from './ui';

export function PoliciesView({ onGoCatalog }: { onGoCatalog: () => void }) {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const savedPolicies = JSON.parse(localStorage.getItem('strahovka-policies') || '[]');
      const savedClaims = JSON.parse(localStorage.getItem('strahovka-claims') || '[]');
      setPolicies(savedPolicies);
      setClaims(savedClaims);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Load persisted policies when this view becomes active.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  if (loading) {
    return (
      <Card className="flex items-center justify-center gap-2 px-6 py-16 text-sm font-semibold text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-[#6595FE]" /> Загружаем полисы…
      </Card>
    );
  }

  if (policies.length === 0) {
    return (
      <EmptyState
        eyebrow="Мои полисы"
        title="Пока нечего защищать"
        text="Добавьте товар в корзину, отметьте «Защитить покупку» и оформите полис — все условия и вердикты будут собраны здесь."
        image="/images/fox-heart.png"
        imageAlt="Довольный лисёнок с сердечком"
        action={
          <Button onClick={onGoCatalog}>
            <ShieldCheck className="h-4 w-4" /> В каталог
          </Button>
        }
      />
    );
  }

  const claimsByPolicy = new Map<string, Claim[]>();
  claims.forEach((claim) => {
    const list = claimsByPolicy.get(claim.policyId) ?? [];
    list.push(claim);
    claimsByPolicy.set(claim.policyId, list);
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#3860BA]">Всё под контролем</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[30px]">Мои полисы</h1>
            <Badge tone="blue" className="px-3 py-1.5">{policies.length} активных</Badge>
          </div>
          <p className="mt-1 text-sm font-medium text-slate-500">Правила, стоимость и история событий — в одном месте.</p>
        </div>
        <img src="/images/fox-happy.png" alt="Лисёнок радуется активной защите" className="hidden h-24 w-24 shrink-0 object-contain sm:block" loading="lazy" />
      </div>

      {policies.map((policy) => {
        const policyClaims = claimsByPolicy.get(policy.id) ?? [];
        return (
          <Card key={policy.id} className="p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E9EEFE] text-[#3860BA]">
                  <FileCheck2 className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-extrabold text-slate-900">{policy.productName}</p>
                  <p className="mt-0.5 text-xs font-semibold leading-relaxed text-slate-500">
                    Полис № {policy.id.slice(0, 8).toUpperCase()} · оформлен {new Date(policy.createdAt).toLocaleDateString('ru-RU')} · количество {policy.quantity}
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-sm font-semibold text-slate-500">Устройство: {formatMoney(policy.productPrice)}</p>
                <p className="text-sm font-extrabold text-[#3860BA]">Полис: {formatMoney(policy.insurancePrice)}</p>
              </div>
            </div>

            {policyClaims.length > 0 && (
              <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                {policyClaims.map((claim) => (
                  <VerdictCard key={claim.id} claim={claim} />
                ))}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

export function VerdictCard({ claim }: { claim: Claim }) {
  const paid = claim.verdict === 'Выплата';
  return (
    <div
      className={cn(
        'rounded-[22px] border p-4',
        paid ? 'border-[#B9CCFB] bg-[#F2F6FF]' : 'border-red-200 bg-red-50/70',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {paid ? (
            <Banknote className="h-5 w-5 text-[#3860BA]" />
          ) : (
            <XCircle className="h-5 w-5 text-red-600" />
          )}
          <p className="text-sm font-extrabold text-slate-900">
            {claim.eventName} — {claim.verdict}
          </p>
        </div>
        <p className={cn('text-lg font-extrabold', paid ? 'text-[#3860BA]' : 'text-red-600')}>
          {paid ? formatMoney(claim.payoutAmount) : '0 ₽'}
        </p>
      </div>
      <blockquote className="mt-2 flex gap-2 rounded-2xl border border-white/80 bg-white/85 p-3 text-xs font-medium leading-relaxed text-slate-600">
        <Quote className="h-4 w-4 shrink-0 text-[#6595FE]" />
        <span>{claim.quote}</span>
      </blockquote>
      <p className="mt-2 text-xs font-semibold text-slate-500">
        {new Date(claim.createdAt).toLocaleString('ru-RU')}
        {paid && ` · ${claim.payoutPercent}% от цены, лимит ${formatMoney(claim.maxSum)}`}
      </p>
    </div>
  );
}
