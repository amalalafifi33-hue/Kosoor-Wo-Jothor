/* Evidence belongs to a concept and an activity, never to a learner's speed. */
globalThis.FractionEngine = (() => {
  const rules = Object.freeze({ window: 5, branch: 2, mastery: 4, reviewErrors: 2 });
  const proofVersion = 2;
  const empty = () => ({
    diagnostic: null, attempts: 0, correct: 0, hints: 0, errors: {}, items: [],
    assistedTasks: {}, mastered: false, verifiedMilestone: false
  });
  const isAdaptive = item => [0,1,2].includes(item.level);
  const recent = (concept, config) => {
    const distinct = new Set();
    return concept.items.filter(item => isAdaptive(item) && item.proof === proofVersion).slice().reverse()
      .filter(item => !distinct.has(item.task) && distinct.add(item.task)).slice(0,config.window).reverse();
  };
  const assistanceKey = event => 'task:' + (event.task || event.id);
  const independent = item => item.correct && !item.assisted;
  function track(concept, event, config = rules) {
    if (event.kind === 'diagnostic') {
      concept.diagnostic = event.correct;
      if (!event.correct && event.error) concept.errors[event.error] = (concept.errors[event.error] || 0) + 1;
      return;
    }
    if (event.kind === 'hint') {
      concept.hints++;
      if (!event.id || event.recordOnly) return;
      const history = concept.assistedTasks ||= {};
      history[assistanceKey(event)] = true;
      return;
    }
    concept.attempts++;
    if (event.correct) concept.correct++;
    else if (event.error) concept.errors[event.error] = (concept.errors[event.error] || 0) + 1;
    const adaptive = isAdaptive(event);
    const task = event.task || event.id;
    const priorIndex = concept.items.findIndex(item => adaptive ? item.task === task || item.id === event.id : item.id === event.id);
    const prior = priorIndex >= 0 ? concept.items[priorIndex] : null;
    let assisted = Boolean(event.assisted);
    if (adaptive) {
      const history = concept.assistedTasks ||= {};
      const key = assistanceKey(event);
      assisted ||= Boolean(history[key] || prior && (!prior.correct || prior.assisted));
      if (assisted || !event.correct) history[key] = true;
    }
    const item = { id:event.id, task, correct:event.correct, assisted, level:event.level };
    if (adaptive) item.proof = proofVersion;
    if (priorIndex < 0 || adaptive && prior.proof !== proofVersion) {
      if (priorIndex >= 0) concept.items.splice(priorIndex,1);
      concept.items.push(item);
    } else if (!prior.correct || !event.correct) {
      // A repeat may correct practice feedback but never adds a new task or refreshes that task's position.
      concept.items[priorIndex] = item;
    }
    if (status(concept, config) === 2) {
      concept.verifiedMilestone = true;
      concept.mastered = true; // Legacy profile readers and earned badges keep the original field.
    }
  }
  function status(concept, config = rules) {
    const window = recent(concept, config);
    const qualified = window.filter(independent);
    const consecutiveErrors = window.slice(-config.reviewErrors);
    if (consecutiveErrors.length === config.reviewErrors && consecutiveErrors.every(item => !item.correct)) return 0;
    if (qualified.length >= config.mastery && qualified.some(item => item.level === 2)) return 2;
    if (qualified.length >= config.branch || (concept.diagnostic === true && window.length < config.reviewErrors) ||
        (concept.verifiedMilestone && window.at(-1)?.correct)) return 1;
    return 0;
  }
  function recommendedLevel(concept, config = rules) {
    const state = status(concept, config);
    if (state !== 1) return state;
    const qualified = recent(concept, config).filter(independent);
    // Promote to Olive after two independent Branch solutions (or a separately chosen Olive success).
    return qualified.filter(item => item.level >= 1).length >= config.branch ? 2 : 1;
  }
  const mastered = concept => status(concept) === 2;
  const improved = concept => concept.diagnostic === false && recent(concept, rules).some(independent);
  function growth(profile) {
    const concepts = Object.values(profile.concepts);
    const mastery = concepts.filter(item => item.verifiedMilestone || mastered(item)).length;
    const improvement = concepts.some(improved);
    const persistence = concepts.some(item => item.items.some(answer => answer.correct && answer.level === 'support'));
    return mastery > 0 && mastery === concepts.length ? 6 : Math.min(5, mastery + Number(improvement) + Number(persistence));
  }
  return { rules, proofVersion, empty, track, status, recommendedLevel, mastered, improved, growth };
})();
