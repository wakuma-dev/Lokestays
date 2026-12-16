import {
    describe,
    expect,
    it,
    beforeAll,
    afterAll,
} from "vitest";
import {
    initializeTestEnvironment,
    type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
let testEnv: RulesTestEnvironment | undefined;
describe("Lokestays Firestore Integration Tests", () => {
    beforeAll(async () => {
        testEnv = await initializeTestEnvironment({
            projectId: "lokestays-test",
        });
    });
    afterAll(async () => {
        await testEnv?.cleanup();
    });
    it("should initialize Firebase testing environment", () => {
        expect(testEnv).toBeDefined();
    });
    it("should create an authenticated user context", () => {
        const context = testEnv!.authenticatedContext("user-123");
        expect(context).toBeDefined();
    });
    it("should create an unauthenticated user context", () => {
        const context = testEnv!.unauthenticatedContext();
        expect(context).toBeDefined();
    });
});