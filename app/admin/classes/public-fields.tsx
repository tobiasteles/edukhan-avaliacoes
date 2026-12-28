"use client";

import { BooleanInput, SelectInput, TextInput, usePermissions } from "react-admin";

// Campos da transparência pública: somente o admin os vê e altera.
export const PublicReportFields = () => {
    const { permissions } = usePermissions();
    if (permissions !== "admin") return null;
    return (
        <>
            <TextInput
                source="unit"
                label="Unidade (nome público)"
                helperText="Aparece no site de transparência exatamente como digitado. Use um apelido para unidades sensíveis."
            />
            <SelectInput
                source="cohort"
                label="Grupo"
                defaultValue="edukhan"
                choices={[
                    { id: "edukhan", name: "Edukhan (participa do programa)" },
                    { id: "control", name: "Controle (não participa)" },
                ]}
            />
            <BooleanInput
                source="publicReport"
                label="Autorizar divulgação anonimizada dos resultados desta turma"
                defaultValue={false}
            />
        </>
    );
};
