/**
 * Words Britfone gets wrong (soot with /uː/, sieve with /iː/) or gives only in
 * an American form (flask with /æ/, version with /ʒ/). Each was found by
 * comparison: Misaki and ipa-dict agree with each other, and none of Britfone's
 * variants agrees with either. Words with two common British forms were left
 * alone. These words come from the next dictionary (Misaki) instead.
 */
export const BRITFONE_ERRORS: ReadonlySet<string> = new Set(`
  accelerate acceleration accelerator accessibility accessory adventurous apparent apparently
  asthma aubergine cauliflower chorus conversion deflection demolition doth exhale fertility
  fiery firewall flask freelance geese glorious glory growling herpes hiring lapel lordship mic
  nominee pageant publicity referral salon salvation sample samples sampling saucepan scuba sieve
  sleight soften soot storage succinct temptation thyroid triumph unsatisfactory vase version versions
  wiring wiry
`.trim().split(/\s+/))
