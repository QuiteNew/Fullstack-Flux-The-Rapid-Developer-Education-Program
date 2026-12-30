# Routing lab

A small Angular 22 app for Class 18. It contains nine route tables in one file. Choose one, and the page shows:

- the table itself;
- buttons for the URLs worth trying;
- the routed page, in a blue frame;
- what matched: the route paths, the path parameters and the query parameters;
- the router's events.

```bash
npm install
npm start            # http://localhost:4200
npm test             # one test per scenario: the claims below really hold
```

To switch scenarios, change `ACTIVE` at the top of [`src/app/scenarios.ts`](src/app/scenarios.ts) and save. The page reloads.

| # | Scenario | Try | What happens |
|---|---|---|---|
| 1 | The basics | `/movies/abc`, `/moviez`, `/movies/1/extra` | `:id` accepts any text, including `abc`. A misspelling or an extra segment falls through to `**` |
| 2 | `**` first | anything | Every URL shows the 404 page. The router takes the **first** route that matches |
| 3 | `:id` before `new` | `/movies/new` | The detail page opens with `id = "new"`; the `new` route is never reached |
| 4 | Redirect without `pathMatch` | — | The app does not start (`NG04014`, shown on the page). Add `pathMatch: 'full'` and save |
| 5 | Input binding off | `/movies/1` | The route has `id = 1`, but the `id` input is `undefined`. Set `inputBinding: true` |
| 6 | Query parameters | `/search?q=matrix&page=3`, `/search?page=abc` | `q` and `page` become inputs. `numberAttribute` turns `page` into a number, so `abc` becomes `NaN` |
| 7 | Nested routes | `/movies` → `/movies/1` | The layout stays on screen and only the inner outlet changes. Here `new` comes before `:id`, so it works |
| 8 | A guard | `/admin` | You are sent to `/login?returnUrl=%2Fadmin`. Logging in takes you back. The **toggle** flips the session |
| 9 | Lazy loading | `/stats` | With DevTools → Network open, a separate JS chunk arrives on the first visit. The event log shows `RouteConfigLoadStart` |

Scenarios 3 and 7 are a matching pair: the same two routes in opposite orders.
