"use client";

import { useMemo } from "react";
import { Admin, Resource, defaultTheme, type AuthProvider } from "react-admin";
import { i18nProvider } from "./i18n";
import { Inicio } from "./inicio";
import simpleRestProvider from 'ra-data-simple-rest';
import { StudentList } from "./student/list";
import { StudentCreate } from "./student/create";
import { StudentEdit } from "./student/edit";
import { ExamList } from "./exams/list";
import { ExamCreate } from "./exams/create";
import { ExamEdit } from "./exams/edit";
import { QuestionList } from "./questions/list";
import { QuestionEdit } from "./questions/edit";
import { QuestionCreate } from "./questions/create";
import { OptionList } from "./question_options/list";
import { OptionCreate } from "./question_options/create";
import { OptionEdit } from "./question_options/edit";
import { ExamResultList } from "./results/list";
import { ExamResultEdit } from "./results/edit";
import { AnnouncementList } from "./announcements/list";
import { AnnouncementCreate } from "./announcements/create";
import { AnnouncementEdit } from "./announcements/edit";
import { ClassList } from "./classes/list";
import { ClassCreate } from "./classes/create";
import { ClassEdit } from "./classes/edit";
import { UserList } from "./users/list";
import { UserCreate } from "./users/create";
import { UserEdit } from "./users/edit";

const tema = {
    ...defaultTheme,
    palette: { mode: "light" as const, primary: { main: "#0a28e6" }, secondary: { main: "#0a28e6" } },
    shape: { borderRadius: 2 },
    typography: { fontFamily: "inherit", fontSize: 15 },
};

const dataProvider = simpleRestProvider("/api");

const makeAuthProvider = (role: string): AuthProvider => ({
    login: async () => {},
    checkAuth: async () => {},
    getPermissions: async () => role,
    checkError: async (error) => {
        if (error?.status === 401) {
            window.location.href = "/entrar/professor";
            throw error;
        }
    },
    logout: async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/entrar/professor";
    },
});

const App = ({ role }: { role: "admin" | "teacher" }) => {
    const authProvider = useMemo(() => makeAuthProvider(role), [role]);
    return (
        <Admin dataProvider={dataProvider} authProvider={authProvider} i18nProvider={i18nProvider} dashboard={Inicio} theme={tema} darkTheme={null}>
           <Resource
           name="classes"
           list={ClassList}
           create={ClassCreate}
           edit={ClassEdit}
           recordRepresentation="name"
           />
           <Resource
           name="students"
           list={StudentList}
           create={StudentCreate}
           edit={StudentEdit}
           recordRepresentation="name"
           />
           <Resource
           name="exams"
           list={ExamList}
           create={ExamCreate}
           edit={ExamEdit}
           recordRepresentation="name"
           />
           <Resource
           name="questions"
           list={QuestionList}
           create={QuestionCreate}
           edit={QuestionEdit}
           recordRepresentation="name"
           />
           <Resource
           name="question_options"
           list={OptionList}
           create={OptionCreate}
           edit={OptionEdit}
           recordRepresentation="name"
           />
           <Resource
           name="exam_results"
           list={ExamResultList}
           edit={role === "admin" ? ExamResultEdit : undefined}
           recordRepresentation="name"
           />
           {role === "admin" && (
           <Resource
           name="announcements"
           list={AnnouncementList}
           create={AnnouncementCreate}
           edit={AnnouncementEdit}
           recordRepresentation="name"
           />
           )}
           {role === "admin" && (
           <Resource
           name="users"
           list={UserList}
           create={UserCreate}
           edit={UserEdit}
           recordRepresentation="name"
           />
           )}
        </Admin>
        
    )
}

export default App;