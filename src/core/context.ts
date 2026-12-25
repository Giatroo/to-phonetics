/**
 * Picks the pronunciation of a heteronym from the sentence around it:
 * "I read it yesterday" /red/, "I will read it" /riːd/, "the object" /ˈɒbdʒekt/,
 * "I object" /əbˈdʒekt/. Rules look at nearby function words and, when a
 * part-of-speech tagger is given, at its tags. When the rules are unsure the
 * word keeps all its dictionary variants.
 */

/** One term from a part-of-speech tagger: where it starts in the text and its tags (Noun, Verb, PastTense…). */
export interface TaggedTerm {
  start: number
  tags: readonly string[]
}

export type Tagger = (text: string) => TaggedTerm[]

/** A word as the rules see it. */
interface Word {
  key: string
  text: string
  tags: ReadonlySet<string>
}

type Role = 'noun' | 'verb' | 'adj'
/** Does a pronunciation (with any -s ending removed) fit? */
type Pick = (ipa: string) => boolean

interface Ctx {
  words: readonly Word[]
  i: number
  word: Word
  /** The word is the -s form of a table entry (records, lives). */
  plural: boolean
  /** The role the general rules give this word. */
  role: () => Role | undefined
}

interface Entry {
  noun?: Pick
  verb?: Pick
  /** Defaults to the noun pronunciation. */
  adj?: Pick
  /** Word-specific rules, tried first: a pronunciation, a role, or undefined to use the general rules. */
  special?: (c: Ctx) => Pick | Role | undefined
}

// ---- Word lists -------------------------------------------------------------

const set = (words: string): ReadonlySet<string> => new Set(words.split(' '))

const DETERMINERS = set('a an the this these those my your his its our their every each no another whose some any several many few')
const MODALS = set(
  "will would can could shall should may might must do does did don't doesn't didn't won't wouldn't can't cannot couldn't " +
    "shan't shouldn't mightn't mustn't let's please",
)
/** Subjects of a bare verb: I record, they live. */
const SUBJECTS = set('i you we they who')
/** Subjects of an -s verb: she records, he lives. */
const SUBJECTS_3SG = set('he she it who')
const OBJECTS = set('me us him them')
const PREPOSITIONS = set('at in on of for with about by from under over into onto without after during through until within upon')
const COPULAS = set("is are was were be been being am seem seems seemed feel feels felt look looks looked become became remain remains remained it's he's she's that's there's what's who's i'm you're we're they're")
const DEGREE = set('very so too quite rather extremely fairly incredibly most more less least how')
/** Words skipped when looking back for an auxiliary: I have never read it. */
const SKIPPABLE = set('not never ever just already also always often sometimes usually really actually still recently finally first only rarely seldom once all both even well probably certainly')

const isDeterminer = (w: Word | undefined): boolean =>
  !!w && (DETERMINERS.has(w.key) || (w.tags.has('Possessive') && !w.tags.has('Pronoun')) || w.tags.has('Cardinal'))
const isNominal = (w: Word | undefined): boolean =>
  !!w && w.tags.has('Noun') && !w.tags.has('Pronoun') && !w.tags.has('Possessive') && !DETERMINERS.has(w.key)
const isModal = (w: Word | undefined): boolean => !!w && (MODALS.has(w.key) || w.key.endsWith("'ll"))
const isCopula = (w: Word | undefined): boolean => !!w && (COPULAS.has(w.key) || w.key.endsWith("'m") || w.key.endsWith("'re"))

// ---- Pronunciation tests ----------------------------------------------------

const has = (re: RegExp): Pick => (ipa) => re.test(ipa)
/** First syllable stressed: ˈɒbdʒekt. */
const initial: Pick = (ipa) => ipa.indexOf('ˈ') === 0
/** A later syllable stressed: əbˈdʒekt. */
const later: Pick = (ipa) => ipa.indexOf('ˈ') > 0
const endsEit: Pick = has(/eɪt$/)
const notEit: Pick = (ipa) => !endsEit(ipa)

// ---- General rules ----------------------------------------------------------

function generalRole(words: readonly Word[], i: number, entry: Entry, plural: boolean): Role | undefined {
  const word = words[i]
  const prev = words[i - 1]
  const prev2 = words[i - 2]
  const next = words[i + 1]
  const nominal = (): Role => (entry.adj && !plural && isNominal(next) ? 'adj' : 'noun')

  if (isDeterminer(prev)) return nominal()
  if (prev && PREPOSITIONS.has(prev.key)) return nominal()
  if (prev?.key === 'to') return plural ? 'noun' : entry.adj && isNominal(next) ? 'adj' : 'verb'
  if (isModal(prev)) return plural ? undefined : 'verb'
  if (prev && (plural ? SUBJECTS_3SG : SUBJECTS).has(prev.key)) return 'verb'
  if (prev && DEGREE.has(prev.key) && entry.adj) return 'adj'
  if (isCopula(prev) && !plural) return 'adj'
  if (prev?.tags.has('Adjective') && !prev.tags.has('Pronoun') && (isDeterminer(prev2) || !prev2)) return nominal()
  // Imperative: Close the door. Present the results.
  if (i === 0 && next && (isDeterminer(next) || OBJECTS.has(next.key) || next.key === 'it')) return 'verb'
  if (next && OBJECTS.has(next.key)) return 'verb'

  if (word.tags.has('Verb')) return 'verb'
  if (word.tags.has('Adjective') || word.tags.has('Adverb')) return 'adj'
  if (word.tags.has('Noun') && !word.tags.has('Pronoun')) return 'noun'
  return undefined
}

// ---- read: past /red/ or present /riːd/ ------------------------------------

const PERFECT_OR_PASSIVE = set(
  "have has had having haven't hasn't hadn't is are was were be been being am isn't aren't wasn't weren't get gets got gotten getting",
)
const PAST_CUES = set('yesterday ago last earlier previously formerly already')
const PRESENT_CUES = set('every usually often sometimes now nowadays currently each daily regularly generally normally typically rarely seldom tomorrow')
/** Verbs whose past is spelt like the present, so their tags say nothing about tense. */
const SAME_FORMS = set('read put set cut let hit hurt shut cost quit spread bet burst cast split upset bid rid shed')
/** Words that start another clause, which may have its own tense. */
const CONJUNCTIONS = set('and but or so because while whereas although though')
const THIRD_PERSON = set('he she it this that someone somebody everyone everybody nobody one')

/** Tense an auxiliary gives the verb after it. */
function auxTense(w: Word | undefined): 'past' | 'present' | undefined {
  if (!w) return undefined
  if (PERFECT_OR_PASSIVE.has(w.key) || w.key.endsWith("'ve") || w.key.endsWith("'s") || w.key.endsWith("'re")) {
    return w.key === "let's" ? 'present' : 'past'
  }
  if (isModal(w) || w.key === 'to') return 'present'
  return undefined
}

function readTense(c: Ctx): 'past' | 'present' | undefined {
  const { words, i } = c
  const prev = words[i - 1]
  // a good read, the read
  if (isDeterminer(prev) || (prev?.tags.has('Adjective') && isDeterminer(words[i - 2]))) return 'present'

  const skippable = (w: Word): boolean =>
    SKIPPABLE.has(w.key) || (w.tags.has('Adverb') && !PAST_CUES.has(w.key) && !PRESENT_CUES.has(w.key) && !w.key.endsWith("n't"))
  let j = i - 1
  while (j >= 0 && skippable(words[j])) j--
  const before = words[j]
  const tense = auxTense(before)
  if (tense) return tense
  // Have you read it? Did you ever read it?
  if (before && (SUBJECTS.has(before.key) || THIRD_PERSON.has(before.key)) && words[j - 1]) {
    let k = j - 1
    while (k >= 0 && SKIPPABLE.has(words[k].key)) k--
    const inverted = auxTense(words[k])
    if (inverted && words[k]?.key !== 'to' && k === j - 1) return inverted
  }
  // Read the book.
  if (i === 0) return 'present'
  // She read it: an -s-less verb after a third-person subject is past.
  if (
    before &&
    (THIRD_PERSON.has(before.key) ||
      (before.tags.has('Noun') && !before.tags.has('Pronoun') && !before.tags.has('Plural') && !before.tags.has('Uncountable') &&
        (before.tags.has('Singular') || before.tags.has('ProperNoun'))))
  ) {
    return 'past'
  }

  // Other words in the sentence. When they disagree (I read it yesterday, and I will read it again tomorrow), only those in the same clause.
  let start = i
  while (start > 0 && !CONJUNCTIONS.has(words[start].key)) start--
  let end = i + 1
  while (end < words.length && !CONJUNCTIONS.has(words[end].key)) end++
  return tenseCues(words, i, 0, words.length) ?? tenseCues(words, i, start, end)
}

/** The tense that time words and other verbs from start to end agree on, if they do. */
function tenseCues(words: readonly Word[], i: number, start: number, end: number): 'past' | 'present' | undefined {
  let past = 0
  let present = 0
  for (let k = start; k < end; k++) {
    if (k === i) continue
    const w = words[k]
    if (PAST_CUES.has(w.key)) past++
    if (PRESENT_CUES.has(w.key)) present++
    if (!w.tags.has('Verb') || SAME_FORMS.has(w.key)) continue
    if (w.tags.has('PastTense') && !w.tags.has('Infinitive')) past++
    else if (w.tags.has('PresentTense') && !w.tags.has('Infinitive') && !w.tags.has('Modal')) present++
  }
  if (past && !present) return 'past'
  if (present && !past) return 'present'
  return undefined
}

// ---- Word-specific helpers --------------------------------------------------

const near = (c: Ctx, cues: ReadonlySet<string>, span = 5): boolean =>
  c.words.some((w, k) => k !== c.i && Math.abs(k - c.i) <= span && cues.has(w.key))

const EYE_CUES = set('eye eyes cry cried crying cries shed wipe wiped wiping weep wept weeping cheek cheeks rolled rolling streamed streaming welled burst sad joy happy laughter sorrow tearful')
const RIP_CUES = set('fabric cloth paper dress shirt jeans trousers pants sleeve seam sail tent ligament muscle meniscus cartilage tendon rip hole repair ripped torn wear apart')
const LEAD_METAL = set('pipe pipes paint poisoning weight weights crystal shot balloon oxide piping roof sheet mine mines ore pencil')
const MINUTE_ADJ_NEXT = set('detail details amount amounts quantity quantities particle particles trace traces difference differences change changes fraction fractions organism organisms crystal crystals droplet droplets fragment fragments portion portions variation variations examination inspection scale error errors proportion proportions')
const LIVE_ADVERB_AFTER = set('go goes going went gone broadcast broadcasting broadcasts stream streamed streaming perform performed performing performs play played playing plays sing sang singing aired airing')
const BOW_ARCHERY = set('tie ties string strings arrow arrows legged')
const BOW_BEFORE_ARCHERY = set('violin cello viola fiddle hair ribbon cross long')
const ROW_LINE_BEFORE = set('front back first second third fourth fifth last death skid top bottom next every each')
const ROW_QUARREL_BEFORE = set('blazing huge big almighty furious family political diplomatic bitter public')

const stressNounVerb: Entry = { noun: initial, verb: later }
const stressAdjLater: Entry = { noun: initial, verb: later, adj: later }
const ate: Entry = { noun: notEit, verb: endsEit }
const sz: Entry = { noun: has(/s$/), verb: has(/z$/) }

// ---- The table --------------------------------------------------------------

const TABLE: Record<string, Entry> = {
  read: {
    special: (c) => {
      const tense = readTense(c)
      return tense === 'past' ? has(/^r[eɛ]d/) : tense === 'present' ? has(/^ri/) : undefined
    },
  },
  lead: {
    noun: has(/^l[eɛ]d/),
    verb: has(/^li/),
    special: (c) => {
      const next = c.words[c.i + 1]
      const prev = c.words[c.i - 1]
      if ((next && LEAD_METAL.has(next.key)) || prev?.key === 'of' || prev?.key === 'pencil') return has(/^l[eɛ]d/)
      // the lead, a lead (position, leash, clue): the metal rarely takes an article.
      if (isDeterminer(prev)) return has(/^li/)
      const role = c.role()
      return role === 'verb' ? 'verb' : undefined
    },
  },
  live: {
    noun: has(/^laɪv/),
    verb: has(/^lɪv/),
    adj: has(/^laɪv/),
    special: (c) => {
      const prev = c.words[c.i - 1]
      if (!c.plural && prev && LIVE_ADVERB_AFTER.has(prev.key)) return 'adj'
      return undefined
    },
  },
  wind: {
    noun: has(/^wɪ/),
    verb: has(/^waɪ/),
    special: (c) => {
      const next = c.words[c.i + 1]?.key
      return next === 'up' || next === 'down' ? 'verb' : undefined
    },
  },
  tear: {
    noun: has(/^tɪ/),
    verb: has(/^t[eɛ]/),
    special: (c) => {
      if (c.words[c.i - 1]?.key === 'and' && c.words[c.i - 2]?.key === 'wear') return has(/^t[eɛ]/)
      const eye = near(c, EYE_CUES)
      const rip = near(c, RIP_CUES)
      if (eye && !rip) return has(/^tɪ/)
      if (rip && !eye) return has(/^t[eɛ]/)
      return undefined
    },
  },
  close: {
    noun: has(/z$/),
    verb: has(/z$/),
    adj: has(/s$/),
    special: (c) => {
      const prev = c.words[c.i - 1]
      const next = c.words[c.i + 1]?.key
      if (c.plural) return undefined
      const verbBefore = prev && (prev.key === 'to' || isModal(prev) || SUBJECTS.has(prev.key) || SUBJECTS_3SG.has(prev.key))
      return (next === 'to' || next === 'by') && !verbBefore ? 'adj' : undefined
    },
  },
  use: sz,
  excuse: sz,
  abuse: sz,
  wound: {
    noun: has(/u/),
    special: (c) => {
      const prev = c.words[c.i - 1]
      const next = c.words[c.i + 1]?.key
      const injure = has(/u/)
      const coiled = has(/aʊ/)
      if (next === 'up' || next === 'down' || next === 'round' || next === 'around' || isCopula(prev)) return coiled
      const role = c.role()
      if (role !== 'verb') return role
      return prev?.key === 'to' || isModal(prev) ? injure : coiled
    },
  },
  bow: {
    verb: has(/aʊ/),
    special: (c) => {
      const prev = c.words[c.i - 1]
      const next = c.words[c.i + 1]
      if ((next && BOW_ARCHERY.has(next.key)) || (prev && BOW_BEFORE_ARCHERY.has(prev.key))) return has(/[əo]ʊ/)
      if (next?.key === 'and' && c.words[c.i + 2]?.key.startsWith('arrow')) return has(/[əo]ʊ/)
      if (next?.key === 'down' || next?.key === 'of') return has(/aʊ/)
      if (prev?.key === 'a' && ['take', 'takes', 'took', 'taking', 'taken'].includes(c.words[c.i - 2]?.key ?? '')) return has(/aʊ/)
      return c.role() === 'verb' ? 'verb' : undefined
    },
  },
  row: {
    verb: has(/[əo]ʊ/),
    special: (c) => {
      const prev = c.words[c.i - 1]
      const prev2 = c.words[c.i - 2]
      const next = c.words[c.i + 1]?.key
      const line = has(/[əo]ʊ/)
      const quarrel = has(/aʊ/)
      if (next === 'of' || (prev?.key === 'a' && prev2?.key === 'in') || (prev && ROW_LINE_BEFORE.has(prev.key))) return line
      if (next === 'with' || next === 'about' || next === 'over' || next === 'between' || (prev && ROW_QUARREL_BEFORE.has(prev.key))) return quarrel
      if (prev?.key === 'a' && ['had', 'have', 'has', 'having'].includes(prev2?.key ?? '')) return quarrel
      return c.role() === 'verb' ? 'verb' : undefined
    },
  },
  minute: {
    noun: initial,
    adj: later,
    special: (c) => {
      if (c.plural) return 'noun'
      const prev = c.words[c.i - 1]
      const next = c.words[c.i + 1]
      if (next && MINUTE_ADJ_NEXT.has(next.key)) return 'adj'
      if (prev && DEGREE.has(prev.key)) return 'adj'
      if (isCopula(prev) && !next) return 'adj'
      // Without a determiner, before a plural noun: minute particles.
      if (!isDeterminer(prev) && next?.tags.has('Plural') && next.tags.has('Noun')) return 'adj'
      return 'noun'
    },
  },
  does: {
    noun: has(/[əo]ʊz/),
    verb: has(/ʌz/),
    special: (c) => (isDeterminer(c.words[c.i - 1]) ? 'noun' : 'verb'),
  },
  dove: {
    noun: has(/ʌ/),
    verb: has(/oʊ/),
  },
  sow: {
    noun: has(/aʊ/),
    verb: has(/[əo]ʊ/),
  },
  polish: {
    special: (c) => {
      const capital = /^[A-Z]/.test(c.word.text)
      const common = has(/^ˈp[ɒɑ]/)
      if (!capital) return common
      if (c.i > 0) return has(/^ˈp[əo]ʊ/)
      // Sentence start: Polish the shoes.
      return c.role() === 'verb' && isDeterminer(c.words[1]) ? common : undefined
    },
  },
  content: stressAdjLater,
  invalid: stressAdjLater,
  upset: stressAdjLater,
  subject: {
    ...stressNounVerb,
    special: (c) => (c.words[c.i + 1]?.key === 'to' && !c.plural ? 'adj' : undefined),
  },
}

// Noun or adjective stressed first, verb stressed later: ˈrekɔːd / rɪˈkɔːd.
for (const word of (
  'object record present produce project desert refuse permit conduct contract increase decrease export import insult ' +
  'suspect perfect convict rebel progress protest conflict combat convert digest extract torment transfer transport update ' +
  'compound console contest discount escort survey address attribute contrast defect insert reject recall refund relay ' +
  'segment transplant upgrade conscript construct converse default discharge ferment impact implant imprint incline ' +
  'invite intern outlaw commune compress conserve consort exploit'
).split(' ')) {
  TABLE[word] ??= stressNounVerb
}

// Noun or adjective ending /ət/, verb ending /eɪt/: an estimate, to estimate.
for (const word of (
  'separate estimate moderate graduate alternate associate advocate approximate appropriate articulate deliberate delegate ' +
  'elaborate intimate subordinate coordinate designate aggregate animate degenerate duplicate initiate predicate ' +
  'syndicate affiliate certificate legitimate desolate consummate precipitate surrogate'
).split(' ')) {
  TABLE[word] ??= ate
}

/** The table entry for a word, also for its -s form (records, lives). */
function entryFor(key: string): { entry: Entry; plural: boolean } | undefined {
  const direct = TABLE[key]
  if (direct) return { entry: direct, plural: false }
  const base = key.endsWith('s') ? TABLE[key.slice(0, -1)] : undefined
  return base ? { entry: base, plural: true } : undefined
}

/** Can context change how this word is said? Used to skip tagging text that has no heteronyms. */
export const isHeteronym = (key: string): boolean => entryFor(key) !== undefined

/** Remove an -s ending so the base word's tests apply: ˈjuːsɪz → ˈjuːs, laɪvz → laɪv. */
const stripS = (ipa: string, key: string): string =>
  key.endsWith('es') && /[sz][ɪə]z$/.test(ipa) ? ipa.slice(0, -2) : ipa.replace(/[sz]$/, '')

export interface ContextWord {
  key: string
  text: string
  variants: readonly string[]
  /** Position of the word in the text. */
  start: number
  /** A sentence break (. ! ? ; or a line break) comes before this word. */
  sentenceStart: boolean
}

/**
 * For each word, the index of the variant its sentence calls for, or
 * undefined when the word is not a heteronym or the rules are unsure.
 */
export function resolveVariants(text: string, words: readonly ContextWord[], tagger?: Tagger): (number | undefined)[] {
  const result: (number | undefined)[] = words.map(() => undefined)
  const targets = words.map((w) => (w.variants.length > 1 ? entryFor(w.key) : undefined))
  if (!targets.some(Boolean)) return result

  const tagsAt = new Map<number, ReadonlySet<string>>()
  if (tagger) {
    for (const term of tagger(text)) if (!tagsAt.has(term.start)) tagsAt.set(term.start, new Set(term.tags))
  }
  const none: ReadonlySet<string> = new Set()

  // Split into sentences.
  const sentences: { word: Word; index: number }[][] = []
  words.forEach((w, index) => {
    if (w.sentenceStart || sentences.length === 0) sentences.push([])
    sentences[sentences.length - 1].push({ word: { key: w.key, text: w.text, tags: tagsAt.get(w.start) ?? none }, index })
  })

  for (const sentence of sentences) {
    const sWords = sentence.map((s) => s.word)
    sentence.forEach(({ index }, i) => {
      const target = targets[index]
      if (!target) return
      const { entry, plural } = target
      const c: Ctx = { words: sWords, i, word: sWords[i], plural, role: () => generalRole(sWords, i, entry, plural) }
      const decided = entry.special?.(c) ?? c.role()
      const pick = typeof decided === 'function' ? decided : decided ? (entry[decided] ?? (decided === 'adj' ? entry.noun : undefined)) : undefined
      if (!pick) return
      const variants = words[index].variants
      const found = variants.findIndex((v) => pick(plural ? stripS(v, words[index].key) : v))
      // Only a real choice: some variants must not fit.
      if (found >= 0 && !variants.every((v) => pick(plural ? stripS(v, words[index].key) : v))) result[index] = found
    })
  }
  return result
}
