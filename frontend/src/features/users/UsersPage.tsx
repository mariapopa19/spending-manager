import { useState, type SubmitEvent } from "react";
import { useCreateUser, useUpdateUserPerson, useUsers } from "./api";
import type { UserRole } from "../../types/domain";
import { Button } from "../../components/ui/Button";
import { Field } from "../../components/ui/Field";
import { ApiError } from "../../lib/ApiError";
import { usePersons } from "../persons/api";

export const UsersPage = () => {
  const { data: users, isLoading, isError, error } = useUsers();
  const { data: persons } = usePersons();
  const createUser = useCreateUser();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [newPersonChoice, setNewPersonChoice] = useState("");
  const [role, setRole] = useState<UserRole>("USER");

  const updateUserPerson = useUpdateUserPerson();
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [draftPersonChoice, setDraftPersonChoice] = useState("");

  const startEditingPerson = (userId: number, personId: number | null) => {
    updateUserPerson.reset();
    setEditingUserId(userId);
    setDraftPersonChoice(personId?.toString() ?? "");
  };

  const savePerson = () => {
    if (editingUserId === null || updateUserPerson.isPending) return;

    updateUserPerson.mutate(
      {
        userId: editingUserId,
        personId: draftPersonChoice === "" ? null : Number(draftPersonChoice),
      },
      { onSuccess: () => setEditingUserId(null) },
    );
  };

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    createUser.mutate(
      {
        username: username.trim(),
        password,
        role,
        personId: newPersonChoice === "" ? null : Number(newPersonChoice),
      },
      {
        onSuccess: () => {
          setUsername("");
          setPassword("");
          setNewPersonChoice("");
          setRole("USER");
        },
      },
    );
  };

  if (isLoading) return <p className="mx-auto max-w-6xl p-6">Se încarcă...</p>;
  if (isError)
    return (
      <p className="mx-auto max-w-6xl p-6 text-red-600">
        Eroare: {error.message}
      </p>
    );

  const personOptions = (
    <>
      <option value="">Fără persoană</option>
      {persons?.map((person) => (
        <option key={person.id} value={String(person.id)}>
          {person.name}
        </option>
      ))}
    </>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Utilizatori</h1>

      <form
        className="flex flex-wrap items-end gap-2 rounded-lg border border-gray-200 p-4"
        onSubmit={handleSubmit}
      >
        <Field label="Utilizator">
          <input
            className="min-w-40 rounded-lg border px-3 py-2 text-sm"
            value={username}
            onChange={(e) => setUsername(e.currentTarget.value)}
            autoComplete="off"
            required
            maxLength={100}
          />
        </Field>
        <Field label="Parolă">
          <input
            type="password"
            placeholder="Minim 8 caractere"
            className="min-w-40 rounded-lg border px-3 py-2 text-sm"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </Field>
        <Field label="Rol">
          <select
            className="rounded-lg border px-3 py-2 text-sm"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            <option value="USER">Utilizator</option>
            <option value="ADMIN">Administrator</option>
          </select>
        </Field>
        <Field label="Persoană">
          <select
            className="rounded-lg border px-3 py-2 text-sm"
            value={newPersonChoice}
            onChange={(e) => setNewPersonChoice(e.currentTarget.value)}
            disabled={!persons || createUser.isPending}
          >
            {personOptions}
          </select>
        </Field>
        <Button type="submit" disabled={createUser.isPending}>
          {createUser.isPending ? "..." : "Adaugă"}
        </Button>
      </form>

      {createUser.isError && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {createUser.error instanceof ApiError &&
          createUser.error.status === 409
            ? "Utilizatorul există deja"
            : createUser.error.message}
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-3 py-2">Utilizator</th>
              <th className="px-3 py-2">Rol</th>
              <th className="px-3 py-2">Stare</th>
              <th className="px-3 py-2">Persoană</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users?.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-3 py-2">{user.username}</td>
                <td className="px-3 py-2">
                  {user.role === "ADMIN" ? "Administrator" : "Utilizator"}
                </td>
                <td className="px-3 py-2">
                  {user.enabled ? "Activ" : "Dezactivat"}
                </td>
                <td className="px-3 py-2">
                  {editingUserId === user.id ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Persoană pentru ${user.username}`}
                          className="rounded-lg border px-3 py-2 text-sm"
                          value={draftPersonChoice}
                          onChange={(e) =>
                            setDraftPersonChoice(e.currentTarget.value)
                          }
                          disabled={updateUserPerson.isPending}
                        >
                          {personOptions}
                        </select>
                        <Button
                          onClick={savePerson}
                          disabled={updateUserPerson.isPending}
                        >
                          Salvează
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => setEditingUserId(null)}
                          disabled={updateUserPerson.isPending}
                        >
                          Renunță
                        </Button>
                      </div>
                      {updateUserPerson.isError && (
                        <p role="alert" className="text-sm text-red-700">
                          {updateUserPerson.error.message}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-4">
                      <span>
                        {user.personId === null
                          ? "Fără persoană"
                          : (persons?.find(
                              (person) => person.id === user.personId,
                            )?.name ?? "—")}
                      </span>

                      <button
                        type="button"
                        aria-label={`Editează persoana pentru ${user.username}`}
                        onClick={() =>
                          startEditingPerson(user.id, user.personId)
                        }
                        disabled={!persons || updateUserPerson.isPending}
                        className="shrink-0 rounded px-2 py-1 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
                      >
                        Editează
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
