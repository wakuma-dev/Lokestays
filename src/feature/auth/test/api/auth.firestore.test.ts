import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { initializeTestEnvironment, 
         type RulesTestEnvironment } from "@firebase/rules-unit-testing";

let testEnv: RulesTestEnvironment;

describe("Lokestays firestore integration test",() => {
    beforeAll(async () => {
        testEnv= await initializeTestEnvironment({
         projectId: "lokestays-test"
        });
    });
    afterAll(async () => {
        await testEnv?.cleanup();
    });
    it("should create authenticated user", () => {
        expect(testEnv).toBeDefined();
    });
    it("should create an authenticated user context", () => {
        const context = testEnv!.authenticatedContext("user-123");
        expect(context).toBeDefined();
    })
});
