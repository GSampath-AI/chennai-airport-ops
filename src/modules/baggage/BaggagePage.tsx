import { KpiTile } from '@/components/KpiTile';
import { useBaggageStore } from '@/core/store';
import { BagSearch } from './BagSearch';
import { BeltPanel } from './BeltPanel';
import { BhsDiagram } from './BhsDiagram';

export function BaggagePage() {
  const kpis = useBaggageStore((s) => s.kpis);
  const bags = useBaggageStore((s) => s.bags);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 overflow-auto p-3">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <KpiTile
          label="First bag (avg)"
          value={kpis?.firstBagAvgMin != null ? `${kpis.firstBagAvgMin} min` : '—'}
          hint="After on-block"
        />
        <KpiTile
          label="Last bag (avg)"
          value={kpis?.lastBagAvgMin != null ? `${kpis.lastBagAvgMin} min` : '—'}
          hint="After on-block"
        />
        <KpiTile
          label="Mishandled / 1000 pax"
          value={kpis ? String(kpis.mishandledPer1000) : '—'}
          hint={kpis ? `${kpis.mishandledCount} bags` : undefined}
        />
        <KpiTile
          label="On belt now"
          value={String(kpis?.bagsOnBelt ?? bags.filter((b) => b.status === 'OnBelt').length)}
          hint={kpis ? `${kpis.bagsProcessed} processed` : undefined}
        />
      </div>

      <div className="grid min-h-0 grid-cols-1 gap-3 lg:grid-cols-2">
        <BeltPanel />
        <BhsDiagram />
      </div>

      <BagSearch />
    </div>
  );
}
