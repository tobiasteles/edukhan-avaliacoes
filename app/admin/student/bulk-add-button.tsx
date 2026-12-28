"use client";

import { useState } from "react";
import { Button, useGetList, useNotify, useRefresh } from "react-admin";

type Created = { id: string; name: string; code: string };

// Cadastro em lote: um nome por linha. Os códigos aparecem UMA vez (só o hash fica no banco).
export const BulkAddStudentsButton = () => {
    const [open, setOpen] = useState(false);
    const [classId, setClassId] = useState("");
    const [names, setNames] = useState("");
    const [busy, setBusy] = useState(false);
    const [created, setCreated] = useState<Created[] | null>(null);
    const { data: classes = [] } = useGetList("classes", { pagination: { page: 1, perPage: 200 } });
    const notify = useNotify();
    const refresh = useRefresh();

    const close = () => {
        setOpen(false);
        setNames("");
        setCreated(null);
        refresh();
    };

    const submit = async () => {
        const list = names.split("\n").map((n) => n.trim()).filter(Boolean);
        if (!classId || list.length === 0) return notify("Escolha a turma e informe ao menos um nome", { type: "warning" });
        setBusy(true);
        const res = await fetch("/api/students/bulk", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ classId: Number(classId), names: list }),
        });
        setBusy(false);
        if (!res.ok) return notify("Não foi possível cadastrar (máx. 80 nomes por vez)", { type: "error" });
        setCreated(await res.json());
    };

    const asText = () => (created ?? []).map((s) => `${s.name}\t${s.code}`).join("\n");
    const copy = async () => {
        await navigator.clipboard.writeText(asText());
        notify("Lista copiada", { type: "info" });
    };
    const download = () => {
        const csv = "nome;codigo\n" + (created ?? []).map((s) => `${s.name.replace(/;/g, ",")};${s.code}`).join("\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
        a.download = "codigos-alunos.csv";
        a.click();
        URL.revokeObjectURL(a.href);
    };

    return (
        <>
            <Button label="Cadastrar vários alunos" onClick={() => setOpen(true)} />
            {open && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
                        {!created ? (
                            <>
                                <h2 className="mb-4 text-lg font-bold">Cadastrar vários alunos</h2>
                                <label className="mb-1 block text-sm font-semibold" htmlFor="bulk-class">Turma</label>
                                <select
                                    id="bulk-class"
                                    value={classId}
                                    onChange={(e) => setClassId(e.target.value)}
                                    className="mb-4 w-full rounded border p-2"
                                >
                                    <option value="">Selecione…</option>
                                    {classes.map((c) => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                                <label className="mb-1 block text-sm font-semibold" htmlFor="bulk-names">Nomes (um por linha)</label>
                                <textarea
                                    id="bulk-names"
                                    value={names}
                                    onChange={(e) => setNames(e.target.value)}
                                    rows={10}
                                    className="w-full rounded border p-2"
                                />
                                <div className="mt-4 flex justify-end gap-2">
                                    <Button label="Cancelar" onClick={close} />
                                    <Button label={busy ? "Cadastrando…" : "Cadastrar"} onClick={submit} disabled={busy} variant="contained" />
                                </div>
                            </>
                        ) : (
                            <>
                                <h2 className="mb-1 text-lg font-bold">{created.length} aluno(s) cadastrado(s)</h2>
                                <p className="mb-4 text-sm text-amber-800">
                                    Anote ou baixe os códigos agora: por segurança eles não serão exibidos de novo
                                    (só é possível gerar um novo código).
                                </p>
                                <table className="w-full text-sm">
                                    <tbody>
                                        {created.map((s) => (
                                            <tr key={s.id} className="border-b">
                                                <td className="py-1.5">{s.name}</td>
                                                <td className="py-1.5 text-right font-mono font-bold tracking-wider">{s.code}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                <div className="mt-4 flex justify-end gap-2">
                                    <Button label="Copiar" onClick={copy} />
                                    <Button label="Baixar CSV" onClick={download} />
                                    <Button label="Concluir" onClick={close} variant="contained" />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};
