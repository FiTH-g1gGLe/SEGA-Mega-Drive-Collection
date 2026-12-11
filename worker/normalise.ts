const GENRES: [RegExp, string][] = [
  [/compil/i, 'Compilation'],
  [/beat.?em|brawler/i, "Beat 'em up"],
  [/fight|versus/i, 'Fighting'],
  [/shoot.?em|shmup|plane|vertical|horizontal/i, "Shoot 'em up"],
  [/run and gun|shooter/i, 'Run and gun'],
  [/platform/i, 'Platformer'],
  [/rpg|role/i, 'RPG'],
  [/rac|driv/i, 'Racing'],
  [/football|soccer|basket|baseball|hockey|golf|tennis|boxing|rugby|wrestl|sport|cricket|snooker|pinball/i, 'Sports'],
  [/puzzle/i, 'Puzzle'],
  [/strateg/i, 'Strategy'],
  [/simul/i, 'Simulation'],
  [/adventure/i, 'Action & adventure'],
  [/action|arcade/i, 'Action'],
]

export function genre(...candidates: (string | null | undefined)[]) {
  for (const c of candidates) {
    if (!c) continue
    for (const [re, name] of GENRES) if (re.test(c)) return name
  }
  return 'Other'
}

export function players(...candidates: (string | null | undefined)[]) {
  for (const c of candidates) {
    if (!c) continue
    const nums = (c.match(/\d+/g) ?? []).map(Number)
    if (!nums.length) continue
    const max = Math.max(...nums)
    return max <= 1 ? '1' : `1-${max}`
  }
  return null
}
