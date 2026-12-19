import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { STAGES } from '@/lib/constants';
import { formatRupiahShort } from '@/lib/format';
import type { Lead, LeadStage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ErrorState, PageHeader } from '@/components/common';
import { LeadFormDialog } from '@/features/leads/lead-form-dialog';

const BOARD_KEY = ['leads', 'board'];

/**
 * Papan kanban pipeline penjualan.
 * Kartu lead bisa di-drag ke kolom lain (desktop) atau dipindah lewat menu "..." (keyboard & HP).
 */
export function PipelinePage() {
  const queryClient = useQueryClient();
  const [dragOver, setDragOver] = useState<LeadStage | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formStage, setFormStage] = useState<LeadStage>('NEW');

  const { data: leads, isLoading, error, refetch } = useQuery({
    queryKey: BOARD_KEY,
    queryFn: () => api.get<Lead[]>('/leads/board'),
  });

  /**
   * Optimistic update: tampilan langsung diubah SEBELUM server menjawab,
   * agar terasa cepat. Jika server gagal, tampilan dikembalikan.
   */
  const move = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: LeadStage }) => api.patch<Lead>(`/leads/${id}/stage`, { stage }),
    onMutate: async ({ id, stage }) => {
      await queryClient.cancelQueries({ queryKey: BOARD_KEY });
      const previous = queryClient.getQueryData<Lead[]>(BOARD_KEY);
      queryClient.setQueryData<Lead[]>(BOARD_KEY, (old) => old?.map((l) => (l.id === id ? { ...l, stage } : l)));
      return { previous };
    },
    onError: (e: Error, _v, ctx) => {
      queryClient.setQueryData(BOARD_KEY, ctx?.previous);
      toast.error(e.message);
    },
    onSuccess: (lead) => {
      if (lead.stage === 'WON') toast.success(`${lead.name} deal! Otomatis ditambahkan ke pelanggan.`);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const handleDrop = (stage: LeadStage, e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData('text/plain');
    const lead = leads?.find((l) => l.id === id);
    if (lead && lead.stage !== stage) move.mutate({ id, stage });
  };

  return (
    <>
      <PageHeader
        title="Pipeline"
        description="Geser kartu ke kolom lain untuk memindahkan tahap lead."
        actions={
          <Button
            onClick={() => {
              setFormStage('NEW');
              setFormOpen(true);
            }}
          >
            <Plus /> Tambah lead
          </Button>
        }
      />

      {error ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
          <div className="grid min-w-[1260px] grid-cols-6 gap-3">
            {STAGES.map((stage) => {
              const items = leads?.filter((l) => l.stage === stage.value) ?? [];
              const total = items.reduce((s, l) => s + l.value, 0);
              return (
                <section
                  key={stage.value}
                  aria-label={`Kolom ${stage.label}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(stage.value);
                  }}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={(e) => handleDrop(stage.value, e)}
                  className={cn(
                    'flex min-h-[60vh] flex-col rounded-2xl border border-border/60 bg-muted/60 p-2 transition-[background-color,border-color,box-shadow] duration-200',
                    dragOver === stage.value && 'border-lime bg-primary-soft shadow-[inset_0_0_0_2px_var(--lime)]',
                  )}
                >
                  <header className="flex items-center justify-between px-2 py-2">
                    <div className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full ring-4 ring-card" style={{ background: stage.color }} aria-hidden="true" />
                      <h2 className="text-sm font-bold">{stage.label}</h2>
                      <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-bold text-muted-foreground shadow-card">{items.length}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="size-7"
                      aria-label={`Tambah lead di ${stage.label}`}
                      onClick={() => {
                        setFormStage(stage.value);
                        setFormOpen(true);
                      }}
                    >
                      <Plus />
                    </Button>
                  </header>
                  <p className="px-2 pb-2 text-xs text-muted-foreground">{formatRupiahShort(total)}</p>

                  <div className="flex flex-1 flex-col gap-2">
                    {isLoading &&
                      Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
                    {items.map((lead) => (
                      <article
                        key={lead.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', lead.id)}
                        className="nx-card-lift cursor-grab rounded-xl border border-border/60 bg-card p-3.5 shadow-card active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <Link to={`/leads/${lead.id}`} className="min-w-0 text-sm font-semibold hover:text-primary-strong">
                            <span className="line-clamp-2">{lead.company ?? lead.name}</span>
                          </Link>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" className="-mr-1 -mt-1 size-7" aria-label={`Pindahkan ${lead.name}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                              <DropdownMenuLabel className="text-xs text-muted-foreground">Pindahkan ke</DropdownMenuLabel>
                              {STAGES.filter((s) => s.value !== lead.stage).map((s) => (
                                <DropdownMenuItem key={s.value} onSelect={() => move.mutate({ id: lead.id, stage: s.value })}>
                                  <span className="size-2 rounded-full" style={{ background: s.color }} />
                                  {s.label}
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                        {lead.company && <p className="truncate text-xs text-muted-foreground">{lead.name}</p>}
                        <div className="mt-3 flex items-center justify-between">
                          <span className="text-sm font-semibold">{formatRupiahShort(lead.value)}</span>
                          <span title={lead.owner.name}>
                            <Avatar name={lead.owner.name} className="size-6 text-[10px]" />
                          </span>
                        </div>
                      </article>
                    ))}
                    {!isLoading && items.length === 0 && (
                      <p className="rounded-xl border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                        Seret kartu ke sini
                      </p>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      <LeadFormDialog open={formOpen} onOpenChange={setFormOpen} defaultStage={formStage} />
    </>
  );
}
