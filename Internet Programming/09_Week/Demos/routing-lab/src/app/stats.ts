// Loaded lazily in scenario 9: watch the Network tab — this file only arrives when you open /stats.
import { Component } from '@angular/core';

@Component({
  selector: 'uacs-stats',
  template: `<h2>Stats</h2><p>This component came in its own chunk, downloaded on first visit.</p>`,
})
export default class Stats {}
