NOW: 6 entropy-cross-entropy-kl task A next

# Local build log

One line per task: `<#> <slug> <task> done|failed — <check last line>`.

0 renumber (task 0) done — Test Files 70 passed (70), Tests 1662 passed (1662)

1 eigenvectors A done -- Test Files 2 passed (2), Tests 17 passed (17)
1 eigenvectors B done -- Test Files 2 passed (2), Tests 21 passed (21); tsc clean
1 eigenvectors C done -- tsc clean; eslint src/viz/linear-algebra/eigenvectors clean
1 eigenvectors D done -- Test Files 71 passed (71), Tests 1677 passed (1677); build 65 pages
2 svd-low-rank A done -- Test Files 2 passed (2), Tests 17 passed (17); sigma 2.47 / 0.77, |det A| 1.9, v1 at 35.4 deg
2 svd-low-rank B done -- Test Files 2 passed (2), Tests 19 passed (19); tsc clean; facade energy 92.6% at k=1, 97.2% at k=2 (95% first at k=2), STONE 0.5 so the threshold straddles
2 svd-low-rank C done -- tsc clean; eslint src/viz/linear-algebra/svd-low-rank clean; browser: no console errors, pull drives all six steps, turns buttons reveal at step IV
2 svd-low-rank D done -- Test Files 72 passed (72), Tests 1687 passed (1687); build 65 pages
3 distributions-and-sampling A done -- Test Files 2 passed (2), Tests 17 passed (17)
3 distributions-and-sampling B done -- Test Files 2 passed (2), Tests 36 passed (36); tsc clean; eslint clean; exponential pinned to the window's left edge, check II = rest at station II with fallen >= 1,000
3 distributions-and-sampling C done -- tsc clean; eslint clean; browser: all six states render (screenshots in _temp), the roundel cuts only at VI
3 distributions-and-sampling D done -- Test Files 73 passed (73), Tests 1704 passed (1704); build 65 pages; form.ts deleted (no importers)
4 bayes-rule A done -- Test Files 2 passed (2), Tests 17 passed (17)
4 bayes-rule B done -- Test Files 2 passed (2), Tests 25 passed (25); tsc clean; eslint clean; 1% gives 9 of 59 (15%), 20% gives 180 of 220 (82%), second test 8 of 11 (73%)
4 bayes-rule C done -- tsc clean; eslint src/viz/probability/bayes-rule clean; screenshots of all six states at 1920x1080 checked, no console errors
4 bayes-rule D done -- Test Files 74 passed (74), Tests 1714 passed (1714); build 65 pages; form.ts and the Beta-binomial helpers deleted (no importers)
5 lln-and-clt A done -- Test Files 2 passed (2), Tests 17 passed (17)
5 lln-and-clt B done -- Test Files 2 passed (2), Tests 20 passed (20); tsc clean; eslint clean; pile sd within 10% of sigma/sqrt(n) for all four parents at n = 1, 5, 30
5 lln-and-clt C done -- tsc clean; eslint src/viz/probability/lln-and-clt clean; screenshots of all six states plus VI turned to two humps and the spike, no console errors
5 lln-and-clt D done -- Test Files 75 passed (75), Tests 1726 passed (1726); build 65 pages; form.ts, runningMean and histogram deleted (no importers)
