'use client';

import { Button } from '@/components/primitives/Button';

export function PrintTrigger() {
  return (
    <Button type="button" variant="accent" onClick={() => window.print()}>
      karte drucken
    </Button>
  );
}
