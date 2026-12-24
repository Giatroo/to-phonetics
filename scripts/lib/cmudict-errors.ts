/**
 * Words CMUdict gets wrong (chimera with /tʃ/, thyme with /θ/, viscount with
 * /s/). Each was found by comparing consonants: Misaki and Wiktionary agree
 * with each other, and none of CMUdict's variants agrees with either.
 * Misaki's pronunciation is used for these instead.
 */
export const CMUDICT_ERRORS: ReadonlySet<string> = new Set(`
  accursed adagio agin ankh antimatter antinomy apoptosis armiger astrophysicist aubergine
  bemusement beneficent beret binging blithely blotch boatswain boink bolognese borrowing
  boudoir bouillon bracero brazier brougham caprese casbah cataclysm catsup caudillo chalcedony
  chimera cholla chyron collagen concha conger congeries contemptuously coos cowabunga crumby
  cynosure dais deliciously dengue dissociate duce dumbass echinacea ennui esophageal espionage
  evacuation evasive execrable exhume extenuate extrinsic faux fundraising furtherance furthest
  fuselage fustian gangbanger gangly gangrene gesundheit gibberish gracias groundskeeper guyot
  haute hemorrhagic hisself hola hombre hotshot idiosyncrasy idiosyncratic inasmuch increment
  inculcate indica indivisible inexplicable ingratiate interpolate interpolation intrinsic
  jocose lachrymose lagniappe largesse laugher legalese leisurely loathing loge loggia lough
  luge mademoiselle maharaja mandala mantilla maquiladora merengue mesmerism metastases mezzo
  microfiche misogynist misogyny mortuary multilingual newsflash noir numismatist palazzo
  palimpsest pancreas pancreatic paparazzi patzer perfusion phenolphthalein phenomenology
  phytoplankton pigmented pinot piranha pirouette pretzel qi qing rager ringgit risotto rosette
  schizophrenic seigniorage synapse syncope temptation tern thither thunk thyme triage trowel
  typology ubuntu vancomycin verboten vesicle viscount visualization whimsy willowy writhe zhou
`.trim().split(/\s+/))
