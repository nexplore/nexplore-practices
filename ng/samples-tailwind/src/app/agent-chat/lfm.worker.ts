import {
    AutoModelForCausalLM,
    AutoTokenizer,
    env,
    InterruptableStoppingCriteria,
    TextStreamer,
} from '@huggingface/transformers';
import { lfmId, LfmOutput, lfmPrompt, lfmRevision } from './lfm-format';
import type { LfmCommand, LfmReply } from './lfm-protocol';

const send = (reply: LfmReply) => globalThis.postMessage(reply);
let tokenizer: Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>;
let model: Awaited<ReturnType<typeof AutoModelForCausalLM.from_pretrained>>;
let callNumber = 0;

async function load() {
    env.allowLocalModels = false;
    const wasm = env.backends.onnx.wasm;
    if (wasm) {
        const runtime = new URL('./assets/onnx/', globalThis.location.href);
        wasm.wasmPaths = {
            mjs: new URL('ort-wasm-simd-threaded.asyncify.mjs', runtime).href,
            wasm: new URL('ort-wasm-simd-threaded.asyncify.wasm', runtime).href,
        };
    }
    tokenizer = await AutoTokenizer.from_pretrained(lfmId, { revision: lfmRevision });
    model = await AutoModelForCausalLM.from_pretrained(lfmId, {
        revision: lfmRevision,
        device: 'webgpu',
        dtype: 'q4f16',
        progress_callback: (event) => {
            if (event.status === 'progress_total' && Number.isFinite(event.progress))
                send({ type: 'progress', value: Math.floor(event.progress) });
        },
    });
    send({ type: 'ready' });
}

async function generate(
    { id, request }: Extract<LfmCommand, { type: 'generate' }>,
    stop: InterruptableStoppingCriteria
) {
    const { messages, tools } = lfmPrompt(request);
    const inputs = tokenizer.apply_chat_template(messages, {
        tools,
        add_generation_prompt: true,
        return_dict: true,
        tokenize: true,
    });
    const decoder = new LfmOutput(request.tools, () => 'lfm-' + ++callNumber);
    let outputTokens = 0;
    const streamer = new TextStreamer(tokenizer, {
        skip_prompt: true,
        skip_special_tokens: false,
        token_callback_function: (ids) => (outputTokens += ids.length),
        callback_function: (text) => decoder.write(text).forEach((event) => send({ type: 'event', id, event })),
    });
    const output = await model.generate({
        ...inputs,
        max_new_tokens: 256,
        do_sample: false,
        streamer,
        stopping_criteria: stop,
    });
    if ('dispose' in output && typeof output.dispose === 'function') output.dispose();
    if (stop.interrupted) return;
    for (const event of decoder.finish()) send({ type: 'event', id, event });
    send({ type: 'event', id, event: { type: 'usage', usage: { inputTokens: inputs.input_ids.size, outputTokens } } });
    send({ type: 'done', id });
}

const stops = new Map<number, InterruptableStoppingCriteria>();
let queue = Promise.resolve();
globalThis.addEventListener('message', ({ data }: MessageEvent<LfmCommand>) => {
    if (data.type === 'stop') {
        stops.get(data.id)?.interrupt();
        return;
    }
    if (data.type === 'load') {
        queue = queue.then(load).catch(() => send({ type: 'error' }));
        return;
    }
    const stop = new InterruptableStoppingCriteria();
    stops.set(data.id, stop);
    queue = queue
        .then(async () => {
            if (!stop.interrupted) await generate(data, stop);
        })
        .catch(() => send({ type: 'error' }))
        .finally(() => stops.delete(data.id));
});
