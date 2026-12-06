describe("JobTracker", () => {
  it("tests JobTracker", () => {
    cy.viewport(1440, 900);
    cy.visit("http://localhost:5173/");
    cy.get("header a[href=\"/signup\"]").click();
    cy.location("href").should("eq", "http://localhost:5173/signup");
    cy.get("input[name=\"name\"]").click();
    cy.get("input[name=\"name\"]").type("Recorder Test");
    cy.get("input[name=\"email\"]").type("recorder@example.test");
    cy.get("input[name=\"password\"]").type("Recorder-Test-2026");
    cy.get("input[name=\"confirm\"]").type("Recorder-Test-2026");
    cy.get(".auth-card button.btn.primary").click();
    cy.get(".top-actions button.btn.primary").click();
    cy.get(".modal input[name=\"company\"]").type("Recorder Co");
    cy.get(".modal input[name=\"position\"]").type("QA Intern");
    cy.get(".modal input[name=\"location\"]").type("Toronto");
    cy.get(".modal button[type=\"submit\"]").click();
    cy.get(".nav a[href=\"/board\"]").click();
    cy.location("href").should("eq", "http://localhost:5173/board");
    cy.get(".nav a[href=\"/applications\"]").click();
    cy.location("href").should("eq", "http://localhost:5173/applications");
    cy.get(".nav a[href=\"/interviews\"]").click();
    cy.location("href").should("eq", "http://localhost:5173/interviews");
    cy.get(".nav a[href=\"/board\"]").click();
    cy.location("href").should("eq", "http://localhost:5173/board");
    cy.get("article.jcard").click();
    cy.get(".modal button.btn.danger").click();
    cy.get(".modal button.danger-fill").click();
    cy.get(".nav a[href=\"/profile\"]").click();
    cy.location("href").should("eq", "http://localhost:5173/profile");
    cy.get(".panel button.btn.danger").click();
    cy.get(".panel form input[type=\"password\"]").type("Recorder-Test-2026");
    cy.get(".panel form button.danger-fill").click();
    cy.location("href").should("eq", "http://localhost:5173/signin");
  });
});
//# recorderSourceMap=BCBDBECGBHBIBJBKBLBMBNBOBPBQBRCTCVCXCZBaBbBcCeBfBgBC
