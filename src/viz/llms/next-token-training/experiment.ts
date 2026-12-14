export function tokenLoss(probabilities: number[], mask: boolean[]) {
  const terms = probabilities.map((p,i) => mask[i] ? -Math.log(p) : null);
  const valid = terms.filter((n): n is number => n !== null);
  const sum = valid.reduce((a,b)=>a+b,0);
  const mean = valid.length ? sum/valid.length : null;
  return {terms, count:valid.length, sum, mean, perplexity:mean===null ? null : Math.exp(mean)};
}
export function tokensForBudget(parametersB: number) {
  // In billions each, N·D is measured in units of 10^18.
  return 120/(6*parametersB);
}
