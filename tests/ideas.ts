import type { Form } from '../src/ideas.ts'

export function prism(choice: Form = 'alternatives') {
  const forms: Form[] = ['yes_no', 'alternatives', 'open', 'greeting', 'unclear']
  return { model: 'sarvam-prism', answers: { form: {
    type: 'choice', choice, confidence: 0.96,
    probabilities: Object.fromEntries(forms.map(f => [f, f === choice ? 0.96 : 0.01])),
  } } }
}

export function chat(options: string[]) {
  return {
    choices: [{ finish_reason: 'stop', message: {
      role: 'assistant', content: JSON.stringify({ options }), tool_calls: null,
    } }],
  }
}
