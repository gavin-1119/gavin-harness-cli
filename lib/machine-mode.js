function finalResult(snapshot) {
    const assistants = snapshot.transcript.filter(node => node.kind === 'assistant');
    const result = assistants.at(-1);
    const deliverables = snapshot.transcript.flatMap(node => node.kind === 'deliverables' ? node.paths : []);
    const error = snapshot.error ?? (result === undefined ? 'Agent completed without an assistant response.' : undefined);
    return {
        ok: error === undefined,
        ...(snapshot.sessionId === undefined ? {} : { sessionId: snapshot.sessionId }),
        cwd: snapshot.cwd,
        ...(snapshot.provider === undefined ? {} : { provider: snapshot.provider }),
        ...(snapshot.model === undefined ? {} : { model: snapshot.model }),
        ...(result === undefined ? {} : { result: result.text }),
        deliverables: [...new Set(deliverables)],
        ...(snapshot.notice === undefined ? {} : { notice: snapshot.notice }),
        ...(error === undefined ? {} : { error }),
    };
}
export async function runMachineMode(controller, io, startup) {
    const mode = startup.output;
    if (mode !== 'json' && mode !== 'jsonl')
        throw new Error('machine mode requires --json or --jsonl');
    if (startup.prompt === undefined) {
        const result = { ok: false, error: 'A prompt is required with --json or --jsonl.', deliverables: [] };
        io.write(`${JSON.stringify(mode === 'jsonl' ? { type: 'result', ...result } : result)}\n`);
        return 2;
    }
    let dispose = () => { };
    let lastPhase;
    const nodeVersions = new Map();
    const emitSnapshot = () => {
        if (mode !== 'jsonl')
            return;
        const snapshot = controller.snapshot();
        if (snapshot.phase !== lastPhase) {
            lastPhase = snapshot.phase;
            io.write(`${JSON.stringify({ type: 'phase', phase: snapshot.phase, sessionId: snapshot.sessionId })}\n`);
        }
        for (const node of snapshot.transcript) {
            const encoded = JSON.stringify(node);
            if (nodeVersions.get(node.id) === encoded)
                continue;
            nodeVersions.set(node.id, encoded);
            io.write(`${JSON.stringify({ type: 'transcript', node })}\n`);
        }
    };
    try {
        dispose = controller.subscribe(emitSnapshot);
        await controller.start(startup.resume);
        emitSnapshot();
        await controller.submit(startup.prompt);
        const result = finalResult(controller.snapshot());
        io.write(`${JSON.stringify(mode === 'jsonl' ? { type: 'result', ...result } : result)}\n`);
        return result.ok ? 0 : 1;
    }
    catch (error) {
        const result = {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
            deliverables: [],
        };
        io.write(`${JSON.stringify(mode === 'jsonl' ? { type: 'result', ...result } : result)}\n`);
        return 1;
    }
    finally {
        dispose();
        await controller.stop().catch(() => { });
        io.close();
    }
}
//# sourceMappingURL=machine-mode.js.map