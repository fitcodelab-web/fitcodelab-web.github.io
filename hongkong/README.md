# Hong Kong + Macau trip board

Static pages for the December 2026 trip: day plan, places, to-do list, buy list and spend tracker.

- Served at `/hongkong/` on this site. The wedding invite pages are not touched by it.
- Ticks and spends are saved to a shared log in the same database project the invite used. The log is two private tables, `trip.keys` and `trip.log`. Nothing can read or write them directly. The page goes through four functions: `trip_pull`, `trip_put`, `trip_merge` and `trip_del`.
- The log opens with the trip code in the link (`?k=...`). The code is not stored in this repository, only its hash is stored in the database. Anyone with the full link can read and change the log, so share it only with people who should.
- Opened without the code, the board still works, but ticks and spends stay on that phone.

## To remove it

1. Delete this folder.
2. In the database, run:

```sql
drop function public.trip_pull(text, bigint), public.trip_put(text, text, jsonb),
  public.trip_merge(text, text, jsonb), public.trip_del(text, text);
drop schema trip cascade;
```
