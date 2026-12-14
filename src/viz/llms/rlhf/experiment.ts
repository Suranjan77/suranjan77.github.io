export const reference = [.5,.3,.2];

export function policyReward(probabilities:number[], rewards:number[], beta:number) {
  const terms = probabilities.map((p,i)=>p===0 ? 0 : p*Math.log(p/reference[i]));
  const kl = Math.max(0,terms.reduce((a,b)=>a+b));
  const expected = probabilities.reduce((total,p,i)=>total+p*rewards[i],0);
  return {terms,kl,expected,objective:expected-beta*kl};
}
export function optimum(rewards:number[],beta:number) {
  const best = Math.max(...rewards);
  // At zero any mix of maximisers works. Use reference proportions on that set.
  const mass = rewards.map((v,i)=>reference[i]*(beta>0 ? Math.exp((v-best)/beta) : Number(v===best)));
  const total = mass.reduce((a,b)=>a+b);
  return mass.map(n=>n/total);
}
export function redistribute(a:number,bShare:number) {
  return [a,(1-a)*bShare,(1-a)*(1-bShare)];
}
