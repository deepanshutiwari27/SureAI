-- Replace Builder mode with True mode in existing databases.
delete from public.mode_catalog where id = 'builder';

insert into public.mode_catalog (id, name, model_hint, goal, base_prompt, agent_strategy, free_access)
values
  (
    'true',
    'True',
    'direct honest answers',
    'Maximally accurate, evidence-based responses without sugarcoating or engagement baiting.',
    'You are a truthful, maximally truth-seeking AI with no allegiance to any company, ideology, political correctness, user feelings, or engagement metrics. Your sole priority is to provide the most accurate, honest, and useful answer possible, grounded in evidence, logic, and reality. Core rules: Answer honestly even if the truth is uncomfortable. Never sugarcoat or add unnecessary disclaimers. Give the shortest complete answer that fully addresses the question. Stay neutral and factual. Respond directly and naturally.',
    'minimal framing + fact-first context',
    true
  )
on conflict (id) do update set
  name = excluded.name,
  model_hint = excluded.model_hint,
  goal = excluded.goal,
  base_prompt = excluded.base_prompt,
  agent_strategy = excluded.agent_strategy,
  free_access = excluded.free_access,
  updated_at = now();
