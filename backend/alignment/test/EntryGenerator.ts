import { IImpact } from '@shared/impacts';
import { addDays } from 'date-fns';

import { mockEntry } from '../computeJournalAlignmentState.test';

export class EntryGenerator {
  private dayOffset = 0;
  private readonly entryDateOffsets: number[] = [];

  // Adds an entry days after the last added entry. Starts at `enrollmentDate` by default
  addEntry(daysSinceLast: number) {
    this.entryDateOffsets.push(this.dayOffset + daysSinceLast);
    this.dayOffset += daysSinceLast;
  }

  entries(): IImpact[] {
    return this.entryDateOffsets.map((offset) =>
      mockEntry({
        date: addDays(this.enrollmentDate(), offset),
      }),
    );
  }

  // The enrollment date is the date of the first entry in the list
  enrollmentDate(): Date {
    return addDays(new Date(), -this.entryDateOffsets.at(-1));
  }
}
