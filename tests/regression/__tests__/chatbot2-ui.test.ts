import { QUICK_SUGGESTIONS, getConversationalActions, parseSmartCard } from '../../../utils/chatbotUtils';

describe('Chatbot 2.0 Phase 3 UI Logic', () => {
  test('quick suggestions exist and contain required intents', () => {
    expect(QUICK_SUGGESTIONS.length).toBeGreaterThan(0);
    expect(QUICK_SUGGESTIONS).toContain('Track my complaint');
    expect(QUICK_SUGGESTIONS).toContain('My complaints');
    expect(QUICK_SUGGESTIONS).toContain('Report an issue');
  });

  test('category options produce expected chatbot input', () => {
    const aiText = 'What type of problem would you like to report?';
    const actions = getConversationalActions(aiText);
    expect(actions).not.toBeNull();
    expect(actions?.type).toBe('category');
    expect(actions?.options).toContain('Road Damage');
    expect(actions?.options).toContain('Garbage / Waste');
  });

  test('location option prompts for Use my current location', () => {
    const aiText = 'Got it. Category: Garbage. Where is the location of the issue?';
    const actions = getConversationalActions(aiText);
    expect(actions).not.toBeNull();
    expect(actions?.type).toBe('location');
    expect(actions?.options).toContain('Use my current location');
  });

  test('confirmation sends yes or cancel', () => {
    const aiText = 'Would you like me to submit it? (Yes/No)';
    const actions = getConversationalActions(aiText);
    expect(actions).not.toBeNull();
    expect(actions?.type).toBe('confirmation');
    expect(actions?.options).toContain('Submit Complaint');
    expect(actions?.options).toContain('Cancel');
  });

  test('parseSmartCard formats tracking properly', () => {
    const text = 'Your most recent complaint is CC-2026. Its current status is SUBMITTED.';
    const result = parseSmartCard(text);
    expect(result.isCard).toBe(true);
    expect(result.title).toBe('Complaint Status');
    expect(result.content).toBe(text);
  });

  test('parseSmartCard formats confirmation review properly', () => {
    const text = 'Please confirm your complaint:\n\nCategory: Road\nLocation: NY\nDescription: Bad\n\nWould you like me to submit it? (Yes/No)';
    const result = parseSmartCard(text);
    expect(result.isCard).toBe(true);
    expect(result.title).toBe('Review Complaint');
    expect(result.content).toBe(text);
  });

  test('parseSmartCard ignores plain text', () => {
    const text = 'I can help you report an issue. What type of problem would you like to report?';
    const result = parseSmartCard(text);
    expect(result.isCard).toBe(false);
    expect(result.title).toBe('');
    expect(result.content).toBe(text);
  });
});
