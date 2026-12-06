"use client";

import { Button, useNotify, useRecordContext } from "react-admin";

export const GenerateCodeButton = () => {
    const record = useRecordContext<{ id: string; name: string }>();
    const notify = useNotify();
    if (!record) return null;

    const generate = async () => {
        if (!window.confirm(`Gerar novo código para ${record.name}? O código atual deixa de funcionar.`)) return;
        const res = await fetch(`/api/students/${record.id}/code`, { method: "POST" });
        if (!res.ok) return notify("Não foi possível gerar o código", { type: "error" });
        const { code } = await res.json();
        notify(`Novo código de ${record.name}: ${code} (anote agora, ele não será exibido de novo)`, {
            type: "success",
            autoHideDuration: 120000,
        });
    };

    return <Button label="Gerar novo código" onClick={generate} />;
};
