import { ACTS, INIT_REGS, PERSON_BY_ID, currUser, type Act, type Person } from "@/app/dugnad/data";

export interface DugnadRepo {
    acts: () => ReadonlyArray<Act>;
    currUser: () => Person;
    regs: () => Map<string, string[]>;
    personById: (id: string) => Person | undefined;
}

export const staticDugnadRepo: DugnadRepo = {
    acts: () => ACTS,
    currUser: () => currUser,
    regs: () => new Map(INIT_REGS),
    personById: (id) => PERSON_BY_ID.get(id),
};
