'use strict';

const LEVELS = new Set(['A2', 'A2+', 'B1', 'B1+', 'B2']);
const EMPTY_CORRECTION = Object.freeze({
  original: '',
  corrected: '',
  errorType: '',
  explanation: '',
  advice: '',
  cefrLevel: '',
  exercise: ''
});

const correctionSchema = {
  type: 'object',
  properties: Object.fromEntries(Object.keys(EMPTY_CORRECTION).map(key => [key, { type: 'string' }])),
  required: Object.keys(EMPTY_CORRECTION)
};

const responseSchema = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    hasCorrection: { type: 'boolean' },
    correction: correctionSchema
  },
  required: ['reply', 'hasCorrection', 'correction']
};
const openAiResponseSchema = {
  ...responseSchema,
  additionalProperties: false,
  properties: {
    ...responseSchema.properties,
    correction: { ...correctionSchema, additionalProperties: false }
  }
};
const AUDIO_MIME_TYPES = new Set([
  'audio/aac',
  'audio/flac',
  'audio/mp3',
  'audio/mp4',
  'audio/mpeg',
  'audio/ogg',
  'audio/wav',
  'audio/webm'
]);

function providerFor(env) {
  const selectedProvider = env.AI_PROVIDER?.trim().toLowerCase();
  if (selectedProvider === 'gemini') {
    if (!env.GEMINI_API_KEY) throw new Error('AI_PROVIDER=gemini nécessite GEMINI_API_KEY.');
    return 'gemini';
  }
  if (selectedProvider === 'openai-compatible') {
    if (!env.AI_API_KEY) throw new Error('AI_PROVIDER=openai-compatible nécessite AI_API_KEY.');
    return 'openai-compatible';
  }
  if (selectedProvider) {
    throw new Error('AI_PROVIDER doit être « gemini » ou « openai-compatible ».');
  }
  if (env.GEMINI_API_KEY) return 'gemini';
  if (env.AI_API_KEY) return 'openai-compatible';
  return null;
}

function validateFeedback(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)
    || typeof value.reply !== 'string' || value.reply.trim().length === 0 || value.reply.length > 12000
    || typeof value.hasCorrection !== 'boolean'
    || !value.correction || typeof value.correction !== 'object' || Array.isArray(value.correction)) {
    throw upstreamError('Le professeur IA a renvoyé une réponse qui ne respecte pas le format attendu.');
  }

  const correction = {};
  for (const key of Object.keys(EMPTY_CORRECTION)) {
    const field = value.correction[key];
    if (typeof field !== 'string' || field.length > 2000) {
      throw upstreamError('Le professeur IA a renvoyé une correction invalide.');
    }
    correction[key] = field.trim();
  }
  if (value.hasCorrection && (!correction.original || !correction.corrected
    || !correction.errorType || !correction.explanation || !correction.advice
    || !correction.exercise || !LEVELS.has(correction.cefrLevel))) {
    throw upstreamError('Le professeur IA a renvoyé une correction incomplète.');
  }
  if (!value.hasCorrection && Object.values(correction).some(Boolean)) {
    throw upstreamError('Le professeur IA a renvoyé une correction incohérente.');
  }
  return { reply: value.reply.trim(), hasCorrection: value.hasCorrection, correction };
}

function feedbackShape(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { topLevelType: Array.isArray(value) ? 'array' : typeof value };
  }
  const correction = value.correction;
  return {
    topLevelKeys: Object.keys(value).slice(0, 20),
    replyType: typeof value.reply,
    hasCorrectionType: typeof value.hasCorrection,
    correctionType: correction === null ? 'null' : Array.isArray(correction) ? 'array' : typeof correction,
    correctionKeys: correction && typeof correction === 'object' && !Array.isArray(correction)
      ? Object.keys(correction).slice(0, 20)
      : undefined,
    correctionFieldTypes: correction && typeof correction === 'object' && !Array.isArray(correction)
      ? Object.fromEntries(Object.entries(correction).slice(0, 20).map(([key, field]) => [
        key,
        field === null ? 'null' : Array.isArray(field) ? 'array' : typeof field
      ]))
      : undefined
  };
}

function validateAndLogFeedback(value, { logger, provider, model, operation }) {
  try {
    return validateFeedback(value);
  } catch (error) {
    logger.error(JSON.stringify({
      event: 'ai.upstream.invalid_response',
      provider,
      model,
      operation,
      validationError: error.message,
      responseShape: feedbackShape(value)
    }));
    throw error;
  }
}

function upstreamError(message, status = 502) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function logUpstreamFailure(logger, provider, operation, cause, { model, endpoint, startedAt, secrets = [] } = {}) {
  logger.error(JSON.stringify({
    event: 'ai.upstream.network_error',
    provider,
    operation,
    model: safeDiagnostic(model, secrets),
    endpoint: endpoint ? safeEndpoint(endpoint, secrets) : undefined,
    durationMs: startedAt ? Date.now() - startedAt : undefined,
    name: cause?.name || 'Error',
    code: cause?.cause?.code || cause?.code || null
  }));
}

function safeEndpoint(value, secrets = []) {
  try {
    const url = new URL(value);
    return safeDiagnostic(`${url.origin}${url.pathname}`, secrets);
  } catch {
    return 'invalid-url';
  }
}

function safeDiagnostic(value, secrets = []) {
  if (typeof value !== 'string') return null;
  let result = value;
  for (const secret of secrets) {
    if (typeof secret === 'string' && secret.length > 0) {
      result = result.split(secret).join('[REDACTED]');
    }
  }
  return result
    .replace(/\bBearer\s+\S+/gi, 'Bearer [REDACTED]')
    .replace(/\b(?:sk|gsk)_[A-Za-z0-9_-]{8,}\b/g, '[REDACTED]')
    .replace(/[\r\n\t]+/g, ' ')
    .slice(0, 500);
}

function responseDiagnostics(response) {
  const headers = {};
  for (const name of [
    'content-type',
    'server',
    'x-groq-region',
    'x-groq-request-id',
    'cf-ray',
    'x-envoy-upstream-service-time',
    'retry-after',
    'x-request-id',
    'request-id',
    'x-ratelimit-limit-requests',
    'x-ratelimit-remaining-requests',
    'x-ratelimit-reset-requests',
    'x-ratelimit-limit-tokens',
    'x-ratelimit-remaining-tokens',
    'x-ratelimit-reset-tokens'
  ]) {
    const value = response.headers.get(name);
    if (value) headers[name] = value.slice(0, 120);
  }
  return headers;
}

async function providerErrorDetails(response, secrets) {
  try {
    const payload = await response.clone().json();
    const error = payload?.error;
    if (!error || typeof error !== 'object') return null;
    const details = {};
    for (const key of ['type', 'code', 'param']) {
      const value = error[key];
      if (typeof value === 'string' || typeof value === 'number') {
        details[key] = safeDiagnostic(String(value), secrets);
      }
    }
    return Object.keys(details).length > 0 ? details : null;
  } catch {
    return null;
  }
}

function safeUsage(usage) {
  if (!usage || typeof usage !== 'object') return undefined;
  const fields = [
    'promptTokenCount', 'candidatesTokenCount', 'totalTokenCount',
    'prompt_tokens', 'completion_tokens', 'total_tokens',
    'input_tokens', 'output_tokens'
  ];
  const result = {};
  for (const field of fields) {
    if (Number.isFinite(usage[field])) result[field] = usage[field];
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function logProviderResponse(logger, { provider, operation, model, endpoint, response, startedAt, error, usage, secrets = [] }) {
  const tokenUsage = safeUsage(usage);
  const event = {
    event: response.ok ? 'ai.upstream.response' : 'ai.upstream.http_error',
    provider,
    operation,
    model: safeDiagnostic(model, secrets),
    endpoint: safeEndpoint(endpoint, secrets),
    status: response.status,
    durationMs: Date.now() - startedAt,
    requestId: response.headers.get('x-request-id') || response.headers.get('request-id') || null,
    rateLimits: responseDiagnostics(response),
    ...(error ? { upstreamError: error } : {}),
    ...(tokenUsage ? { usage: tokenUsage } : {})
  };
  (response.ok ? logger.info : logger.error)(JSON.stringify(event));
}

function instructionsFor(mode, level) {
  return `Tu es un professeur de français patient, bienveillant et exigeant pour un apprenant de niveau ${level}. Réponds en français simple adapté à ce niveau. Mode : ${mode}. Analyse le dernier message et le contexte. Dans reply, réponds naturellement, explique la notion si utile et relance l'apprenant avec une question ou un exercice. Si le message contient une erreur de français pertinente, renseigne hasCorrection=true et chaque champ de correction : phrase exacte d'origine, phrase corrigée, type d'erreur, explication, conseil, niveau parmi A2, A2+, B1, B1+, B2, exercice ciblé. Sinon, hasCorrection=false et tous les champs de correction vides. Ne confonds pas faute et simple préférence stylistique. N'invente aucune information et ne prétends pas certifier un niveau CECRL. Retourne uniquement l'objet JSON conforme au schéma.`;
}

function createAiService({ env = process.env, fetchImpl = fetch, logger = console } = {}) {
  const provider = providerFor(env);

  async function generate(messages, mode, level) {
    if (!provider) return null;
    const systemInstruction = instructionsFor(mode, level);

    if (provider === 'gemini') {
      const model = env.GEMINI_MODEL || 'gemini-3.8-flash';
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const startedAt = Date.now();
      let response;
      try {
        response = await fetchImpl(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: messages.map(message => ({
                role: message.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: message.content }]
              })),
              generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 1200,
                responseFormat: {
                  text: {
                    mimeType: 'APPLICATION_JSON',
                    schema: responseSchema
                  }
                }
              }
            }),
            signal: AbortSignal.timeout(60000)
          });
      } catch (cause) {
        logUpstreamFailure(logger, 'Gemini', 'conversation', cause, {
          model, endpoint, startedAt, secrets: [env.GEMINI_API_KEY]
        });
        const message = cause?.name === 'TimeoutError'
          ? 'Gemini met trop de temps à répondre. Réessayez dans quelques instants.'
          : 'Render n’a pas réussi à joindre Gemini. Réessayez dans quelques instants.';
        const error = upstreamError(message, 504);
        error.cause = cause;
        throw error;
      }

      if (!response.ok) {
        const errorDetails = await providerErrorDetails(response, [env.GEMINI_API_KEY]);
        logProviderResponse(logger, {
          provider: 'Gemini', operation: 'conversation', model, endpoint, response, startedAt,
          error: errorDetails, secrets: [env.GEMINI_API_KEY]
        });
        if (response.status === 429) {
          throw upstreamError('Le quota Gemini est momentanément atteint. Réessayez plus tard.', 429);
        }
        if (response.status === 401 || response.status === 403) {
          throw upstreamError('Gemini a refusé la clé API. Vérifiez GEMINI_API_KEY et les autorisations du projet Google AI Studio.', 502);
        }
        if (response.status === 404) {
          throw upstreamError('Le modèle Gemini configuré est introuvable. Vérifiez GEMINI_MODEL dans Render.', 502);
        }
        throw upstreamError('Gemini est indisponible pour le moment. Réessayez plus tard.');
      }
      logProviderResponse(logger, {
        provider: 'Gemini', operation: 'conversation', model, endpoint, response, startedAt,
        secrets: [env.GEMINI_API_KEY]
      });

      let payload;
      try {
        payload = await response.json();
      } catch (cause) {
        const error = upstreamError('Gemini a renvoyé une réponse illisible.');
        error.cause = cause;
        throw error;
      }
      if (payload.usageMetadata) {
        logger.info(JSON.stringify({
          event: 'ai.upstream.usage',
          provider: 'Gemini',
          operation: 'conversation',
          model,
          usage: safeUsage(payload.usageMetadata)
        }));
      }
      const candidate = payload.candidates?.[0];
      const text = candidate?.content?.parts?.map(part => part.text || '').join('');
      if (typeof text !== 'string' || !text.trim() || candidate.finishReason === 'SAFETY') {
        throw upstreamError('Gemini n’a pas pu produire une réponse pédagogique. Reformulez votre demande.');
      }
      let result;
      try {
        result = JSON.parse(text);
      } catch (cause) {
        const error = upstreamError('Gemini a renvoyé un JSON invalide. Réessayez.');
        error.cause = cause;
        throw error;
      }
      return validateAndLogFeedback(result, { logger, provider: 'Gemini', model, operation: 'conversation' });
    }

    const endpoint = env.AI_API_URL || 'https://api.openai.com/v1/chat/completions';
    const model = env.AI_MODEL || 'gpt-4o-mini';
    const startedAt = Date.now();
    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.AI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemInstruction },
            ...messages
          ],
          temperature: 0.4,
          max_tokens: 1200,
          response_format: {
            type: 'json_schema',
            json_schema: {
              name: 'teacher_feedback',
              strict: true,
              schema: openAiResponseSchema
            }
          }
        }),
        signal: AbortSignal.timeout(20000)
      });
    } catch (cause) {
      logUpstreamFailure(logger, provider, 'conversation', cause, {
        model, endpoint, startedAt, secrets: [env.AI_API_KEY]
      });
      const error = upstreamError('Impossible de joindre le service du professeur. Vérifiez sa configuration ou réessayez.');
      error.cause = cause;
      throw error;
    }
    if (!response.ok) {
      const errorDetails = await providerErrorDetails(response, [env.AI_API_KEY]);
      logProviderResponse(logger, {
        provider, operation: 'conversation', model, endpoint, response, startedAt,
        error: errorDetails, secrets: [env.AI_API_KEY]
      });
      if (response.status === 429) {
        throw upstreamError('Le quota du service IA est momentanément atteint. Réessayez plus tard.', 429);
      }
      if (response.status === 401 || response.status === 403) {
        throw upstreamError('Le service IA a refusé la clé API. Vérifiez AI_API_KEY et les autorisations du projet.', 502);
      }
      if (response.status === 404) {
        throw upstreamError('Le modèle ou l’URL du service IA est introuvable. Vérifiez AI_MODEL et AI_API_URL.', 502);
      }
      throw upstreamError(`Le service du professeur est indisponible (HTTP ${response.status}). Réessayez plus tard.`);
    }
    logProviderResponse(logger, {
      provider, operation: 'conversation', model, endpoint, response, startedAt,
      secrets: [env.AI_API_KEY]
    });
    let payload;
    try {
      payload = await response.json();
    } catch (cause) {
      const error = upstreamError('Le service du professeur a renvoyé une réponse illisible.');
      error.cause = cause;
      throw error;
    }
    if (payload.usage) {
      logger.info(JSON.stringify({
        event: 'ai.upstream.usage',
        provider,
        operation: 'conversation',
        model,
        usage: safeUsage(payload.usage)
      }));
    }
    const text = payload.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      throw upstreamError('Le service du professeur a renvoyé une réponse vide.');
    }
    let result;
    try {
      result = JSON.parse(text);
    } catch (cause) {
      const error = upstreamError('Le service du professeur a renvoyé un JSON invalide. Réessayez.');
      error.cause = cause;
      throw error;
    }
    return validateAndLogFeedback(result, { logger, provider, model, operation: 'conversation' });
  }

  async function transcribeAudio(audio, mimeType) {
    if (!env.GEMINI_API_KEY) {
      throw upstreamError('La transcription audio nécessite Gemini. Vous pouvez saisir votre réponse au clavier.', 503);
    }
    if (!AUDIO_MIME_TYPES.has(mimeType)) {
      throw upstreamError('Ce format audio n’est pas pris en charge. Utilisez un navigateur compatible ou saisissez votre réponse.', 415);
    }
    if (!Buffer.isBuffer(audio) || audio.length < 512 || audio.length > 5 * 1024 * 1024) {
      throw upstreamError('L’enregistrement est vide ou trop volumineux. Réessayez avec une réponse plus courte.', 413);
    }

    const model = env.GEMINI_MODEL || 'gemini-3.8-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const startedAt = Date.now();
    let response;
    try {
      response = await fetchImpl(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body: JSON.stringify({
            contents: [{
              role: 'user',
              parts: [
                { text: 'Transcris fidèlement en français ce que dit la personne. Retourne uniquement la transcription, sans commentaire, sans correction et sans traduction. Si aucune parole intelligible n’est présente, retourne une transcription vide.' },
                { inlineData: { mimeType, data: audio.toString('base64') } }
              ]
            }],
            generationConfig: { temperature: 0, maxOutputTokens: 1000 }
          }),
          signal: AbortSignal.timeout(30000)
        });
    } catch (cause) {
      logUpstreamFailure(logger, 'Gemini', 'transcription', cause, {
        model, endpoint, startedAt, secrets: [env.GEMINI_API_KEY]
      });
      const message = cause?.name === 'TimeoutError'
        ? 'Gemini met trop de temps à transcrire cet audio. Réessayez ou saisissez votre réponse.'
        : 'Render n’a pas réussi à joindre Gemini pour transcrire l’audio. Réessayez ou saisissez votre réponse.';
      const error = upstreamError(message, 504);
      error.cause = cause;
      throw error;
    }

    if (!response.ok) {
      const errorDetails = await providerErrorDetails(response, [env.GEMINI_API_KEY]);
      logProviderResponse(logger, {
        provider: 'Gemini', operation: 'transcription', model, endpoint, response, startedAt,
        error: errorDetails, secrets: [env.GEMINI_API_KEY]
      });
      if (response.status === 429) {
        throw upstreamError('Le quota Gemini est momentanément atteint. Aucun audio n’a été conservé ; réessayez plus tard ou saisissez votre réponse.', 429);
      }
      if (response.status === 401 || response.status === 403) {
        throw upstreamError('Gemini a refusé la clé API. Vérifiez GEMINI_API_KEY et les autorisations du projet Google AI Studio.', 502);
      }
      if (response.status === 404) {
        throw upstreamError('Le modèle Gemini configuré est introuvable. Vérifiez GEMINI_MODEL dans Render.', 502);
      }
      throw upstreamError('Gemini n’a pas pu transcrire cet enregistrement. Vous pouvez réessayer ou saisir votre réponse.');
    }
    logProviderResponse(logger, {
      provider: 'Gemini', operation: 'transcription', model, endpoint, response, startedAt,
      secrets: [env.GEMINI_API_KEY]
    });
    let payload;
    try {
      payload = await response.json();
    } catch (cause) {
      const error = upstreamError('Gemini a renvoyé une transcription illisible. Vous pouvez réessayer ou saisir votre réponse.');
      error.cause = cause;
      throw error;
    }
    if (payload.usageMetadata) {
      logger.info(JSON.stringify({
        event: 'ai.upstream.usage',
        provider: 'Gemini',
        operation: 'transcription',
        model,
        usage: safeUsage(payload.usageMetadata)
      }));
    }
    const candidate = payload.candidates?.[0];
    if (candidate?.finishReason === 'SAFETY') {
      throw upstreamError('Gemini n’a pas pu traiter cet enregistrement. Vous pouvez réessayer ou saisir votre réponse.');
    }
    const transcript = candidate?.content?.parts?.map(part => part.text || '').join('').trim();
    if (typeof transcript !== 'string' || transcript.length > 3000) {
      throw upstreamError('Gemini a renvoyé une transcription invalide. Vous pouvez réessayer ou saisir votre réponse.');
    }
    return transcript;
  }

  return {
    provider,
    configured: Boolean(provider),
    generate,
    transcribeAudio
  };
}

function formatFeedback(result) {
  if (!result.hasCorrection) return result.reply;
  const { original, corrected, errorType, explanation, advice, cefrLevel, exercise } = result.correction;
  return `${result.reply}\n\nPhrase originale : ${original}\nPhrase corrigée : ${corrected}\nType d’erreur : ${errorType}\nExplication : ${explanation}\nConseil : ${advice}\nNiveau indicatif : ${cefrLevel}\nExercice ciblé : ${exercise}`;
}

module.exports = { createAiService, formatFeedback, validateFeedback };
