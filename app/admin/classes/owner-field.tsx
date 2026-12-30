"use client";

import { ReferenceInput, SelectInput, usePermissions } from "react-admin";

// Só o admin escolhe de quem é a turma (o professor cria turmas para si mesmo).
export const OwnerField = () => {
  const { permissions } = usePermissions();
  if (permissions !== "admin") return null;
  return (
    <ReferenceInput source="ownerId" reference="users">
      <SelectInput
        label="Professor responsável"
        optionText="name"
        parse={(value) => value || undefined}
        helperText="Só este professor (e o admin) verá a turma. Vazio em turma nova: fica com você."
      />
    </ReferenceInput>
  );
};
