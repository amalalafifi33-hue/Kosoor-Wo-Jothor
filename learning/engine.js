/* Evidence belongs to a concept and an activity, never to a learner's speed. */
globalThis.FractionEngine = (() => {
  const rules = Object.freeze({ window: 5, branch: 2, mastery: 4, reviewErrors: 2, recheckGap: 3 });
  const empty = () => ({ diagnostic: null, attempts: 0, correct: 0, hints: 0, errors: {}, items: [], mastered: false });
  const isAdaptive = item => [0,1,2].includes(item.level);
  const recent = (concept, config) => concept.items.filter(isAdaptive).slice(-config.window);
  function track(concept, event, config = rules) {
    if (event.kind === 'diagnostic') {
      concept.diagnostic = event.correct;
      if (!event.correct && event.error) concept.errors[event.error] = (concept.errors[event.error] || 0) + 1;
      return;
    }
    if (event.kind === 'hint') {
      concept.hints++;
      const item = concept.items.find(item => item.id === event.id);
      if (item && !item.correct) item.assisted = true;
      return;
    }
    concept.attempts++;
    if (event.correct) concept.correct++;
    else if (event.error) concept.errors[event.error] = (concept.errors[event.error] || 0) + 1;
    const priorIndex = concept.items.findIndex(item => item.id === event.id);
    const prior = priorIndex >= 0 ? concept.items[priorIndex] : null;
    const nearby = prior && concept.items.slice(priorIndex + 1).filter(isAdaptive).length < config.recheckGap;
    // Repeating a recent, already-correct prompt does not refresh its mastery evidence.
    if (nearby && prior.correct && event.correct) return;
    concept.items = concept.items.filter(item => item.id !== event.id);
    // A prompt counts once. Reassess it independently after practice on other prompts.
    concept.items.push({
      id: event.id, correct: event.correct,
      assisted: Boolean(event.assisted || nearby && (prior.assisted || !prior.correct)),
      level: event.level
    });
    if (status(concept, config) === 2) concept.mastered = true;
  }
  function status(concept, config = rules) {
    const window = recent(concept, config);
    const independent = window.filter(item => item.correct && !item.assisted);
    const consecutiveErrors = window.slice(-config.reviewErrors);
    if (consecutiveErrors.length === config.reviewErrors && consecutiveErrors.every(item => !item.correct)) return 0;
    if (independent.length >= config.mastery && independent.some(item => item.level === 2)) return 2;
    if (independent.length >= config.branch || (concept.diagnostic === true && window.length < config.reviewErrors) ||
        (concept.mastered && window.at(-1)?.correct)) return 1;
    return 0;
  }
  function recommendedLevel(concept, config = rules) {
    const state = status(concept, config);
    if (state !== 1) return state;
    const independent = recent(concept, config).filter(item => item.correct && !item.assisted);
    // Promote to Olive after two independent Branch solutions (or a separately chosen Olive success).
    return independent.filter(item => item.level >= 1).length >= config.branch ? 2 : 1;
  }
  function growth(profile) {
    const concepts = Object.values(profile.concepts);
    const mastery = concepts.filter(item => item.mastered).length;
    const improvement = concepts.some(item => item.diagnostic === false && item.items.some(answer => answer.correct));
    const persistence = concepts.some(item => item.items.some(answer => answer.correct && answer.level === 'support'));
    return mastery === concepts.length ? 6 : Math.min(5, mastery + Number(improvement) + Number(persistence));
  }
  return { rules, empty, track, status, recommendedLevel, growth };
})();
