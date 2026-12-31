import React, { useState } from 'react';

import { useWealthChange } from '../../hooks/useWealth';
import type { WealthChange } from '../../services/wealth';
import type { Investment, MoveKind, PendingLine, Wealth } from '../../types/wealth';
import { InvestmentSheet } from './InvestmentSheet';
import { MoveSheet, type MoveDraft } from './MoveSheet';

type Options = {
  startAdding?: boolean;
  /** The one a new deposit or withdrawal starts on. */
  only?: Investment;
  onRemoved?: () => void;
};

/** The add, edit, deposit and withdrawal sheets shared by the savings pages. */
export function useSavingsSheets(data: Wealth | undefined, options: Options = {}) {
  const change = useWealthChange();
  const [editing, setEditing] = useState<Investment | 'new' | null>(
    options.startAdding ? 'new' : null,
  );
  const [move, setMove] = useState<MoveDraft | null>(null);
  const investments = data?.investments ?? [];

  const close = () => {
    change.reset();
    setEditing(null);
    setMove(null);
  };
  const run = (next: WealthChange) => change.mutate(next, { onSuccess: close });

  const sheets = (
    <>
      <InvestmentSheet
        target={editing}
        banks={data?.banks.map((bank) => bank.name) ?? []}
        saving={change.isPending}
        error={change.message}
        onSave={(values) =>
          run(
            editing && editing !== 'new'
              ? { type: 'update', id: editing.id, data: values }
              : { type: 'create', data: values },
          )
        }
        onRemove={(id) =>
          change.mutate(
            { type: 'remove', id },
            {
              onSuccess: () => {
                close();
                options.onRemoved?.();
              },
            },
          )
        }
        onClose={close}
      />
      <MoveSheet
        draft={move}
        investments={options.only ? [options.only] : investments}
        saving={change.isPending}
        error={change.message}
        onSave={({ investment, amount, category }) =>
          run(
            move?.line
              ? { type: 'line', lineId: move.line.id, investment, category }
              : { type: 'move', id: investment, kind: move!.kind, amount, category },
          )
        }
        onClose={close}
      />
    </>
  );

  return {
    sheets,
    run,
    pending: change.isPending,
    error: change.message,
    add: () => setEditing('new'),
    edit: (item: Investment) => setEditing(item),
    move: (kind: MoveKind) => setMove({ kind }),
    /** With a suggestion, a deposit needs only one tap; a withdrawal still asks why. */
    answer: (line: PendingLine, accept = false) => {
      if (investments.length === 0) {
        setEditing('new');
      } else if (accept && line.suggested && line.kind === 'DEPOSIT') {
        run({ type: 'line', lineId: line.id, investment: line.suggested, category: null });
      } else {
        setMove({ kind: line.kind, line });
      }
    },
  };
}
