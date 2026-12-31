"use client";

import { FormDataConsumer, RadioButtonGroupInput, required, TextInput } from "react-admin";

const letras = ["A", "B", "C", "D"];

// A correta precisa ter texto escrito.
const temTexto = (indice: number, form: { alternativas?: string[] }) =>
  form.alternativas?.[indice]?.trim() ? undefined : "Escreva o texto da alternativa marcada";

export const Alternativas = () => (
  <FormDataConsumer>
    {({ formData }) =>
      formData.type === "true_false" ? (
        <RadioButtonGroupInput
          source="correta"
          label="Qual é a resposta certa?"
          choices={[{ id: 0, name: "Verdadeiro" }, { id: 1, name: "Falso" }]}
          validate={required()}
        />
      ) : (
        <>
          {letras.map((letra, i) => (
            <TextInput
              key={letra}
              source={`alternativas.${i}`}
              label={`Alternativa ${letra}${i > 1 ? " (opcional)" : ""}`}
              validate={i < 2 ? required() : undefined}
              fullWidth
            />
          ))}
          <RadioButtonGroupInput
            source="correta"
            label="Qual é a certa?"
            choices={letras.map((name, id) => ({ id, name }))}
            validate={[required(), temTexto]}
          />
        </>
      )
    }
  </FormDataConsumer>
);
