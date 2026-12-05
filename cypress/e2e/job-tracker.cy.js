// End to end test of the whole Job Tracker flow, against the real API and database.
// Run the app first (npm run dev), then: npm run e2e
// The test creates its own throwaway account and deletes it at the end.

const stamp = Date.now();
const user = {
  name: 'Cypress Tester',
  email: `cypress-${stamp}@example.test`,
  password: `E2e-${stamp}-pass`,
};

// Safety net: if a step fails, still delete the throwaway account and its jobs.
after(() => {
  cy.request({ method: 'POST', url: '/api/auth/signin', body: { email: user.email, password: user.password }, failOnStatusCode: false })
    .then((res) => {
      if (res.status !== 200) return;
      cy.request({
        method: 'DELETE', url: '/api/users/me', body: { currentPassword: user.password },
        headers: { Authorization: `Bearer ${res.body.token}` },
      });
    });
});

describe('Job Tracker: full user journey', () => {
  it('lands on the home page with the team logo and sign up options', () => {
    cy.visit('/');
    cy.get('h1').should('contain.text', 'Every job application');
    cy.get('[aria-label="Team Next Step logo"]').should('be.visible');
    cy.contains('a', 'Sign in').should('have.attr', 'href', '/signin');
    cy.contains('a', 'Start free').should('have.attr', 'href', '/signup');
    cy.screenshot('01-landing');
  });

  it('signs up, manages an application end to end, and deletes the account', () => {
    // Sign up
    cy.visit('/');
    cy.contains('a', 'Start free').click();
    cy.location('pathname').should('eq', '/signup');
    cy.contains('label', 'Full name').find('input').type(user.name);
    cy.contains('label', 'Email').find('input').type(user.email);
    cy.contains('label', /^Password/).find('input').type(user.password);
    cy.contains('label', 'Confirm password').find('input').type(user.password);
    cy.contains('button', 'Create account').click();

    // Dashboard, with the signed in navigation
    cy.location('pathname').should('eq', '/');
    cy.get('h1').should('contain.text', 'Cypress');
    cy.get('.side').within(() => {
      cy.contains('Cypress Tester').should('be.visible');
      cy.contains('a', 'My Profile').should('be.visible');
      cy.contains('button', 'Sign out').should('be.visible');
      cy.contains('a', 'Dashboard').should('have.class', 'active');
    });
    cy.contains('Add your first application').should('be.visible');
    cy.screenshot('02-empty-dashboard');

    // Create
    cy.contains('button', 'Add job').click();
    cy.contains('label', 'Company').find('input').type('Cedar Systems');
    cy.contains('label', 'Role').find('input').type('Software Eng. Co-op');
    cy.contains('label', 'Location').find('input').type('Waterloo');
    cy.intercept('POST', '/api/jobs').as('createJob');
    cy.contains('button', 'Add application').click();
    cy.wait('@createJob').its('response.statusCode').should('eq', 201);
    cy.get('.modal').should('not.exist');
    cy.contains('.jcard', 'Cedar Systems').should('be.visible');

    // Read: it shows up on the Applications page and in search
    cy.contains('.nav a', 'Applications').click();
    cy.location('pathname').should('eq', '/applications');
    cy.get('.searchbox input').type('cedar');
    cy.contains('tbody tr', 'Cedar Systems').should('be.visible');
    cy.get('.searchbox input').clear();

    // Update: change the role from the edit form
    cy.contains('tbody tr', 'Cedar Systems').click();
    cy.contains('label', 'Role').find('input').clear().type('Software Developer Co-op');
    cy.intercept('PUT', '/api/jobs/*').as('updateJob');
    cy.contains('button', 'Save changes').click();
    cy.wait('@updateJob').its('response.statusCode').should('eq', 200);
    cy.contains('tbody tr', 'Software Developer Co-op').should('be.visible');

    // Update: drag the card to the Interview column on the board
    cy.contains('.nav a', 'Board').click();
    cy.contains('section.col', 'Applied').contains('.jcard', 'Cedar Systems').trigger('dragstart');
    cy.get('section[aria-label="Interview column"]').trigger('dragover').trigger('drop');
    cy.wait('@updateJob').its('response.body.status').should('eq', 'Interview');
    cy.get('section[aria-label="Interview column"]').contains('.jcard', 'Cedar Systems').should('be.visible');
    cy.screenshot('03-board-after-drag');

    // Delete the application
    cy.contains('.jcard', 'Cedar Systems').click();
    cy.contains('.modal button', 'Delete').click();
    cy.intercept('DELETE', '/api/jobs/*').as('deleteJob');
    cy.contains('.modal', 'Delete this application?').contains('button', 'Delete').click();
    cy.wait('@deleteJob').its('response.statusCode').should('eq', 204);
    cy.contains('.jcard', 'Cedar Systems').should('not.exist');

    // My Profile: delete the account (the user object's delete)
    cy.contains('.nav a', 'My Profile').click();
    cy.location('pathname').should('eq', '/profile');
    cy.contains('Cypress Tester').should('be.visible');
    cy.contains('button', 'Delete my account').click();
    cy.contains('label', 'Enter your password to confirm').find('input').type(user.password);
    cy.contains('button', 'Delete permanently').click();

    // Signed out and sent to the sign in page
    cy.location('pathname').should('eq', '/signin');
    cy.contains('h2', 'Sign in').should('be.visible');
    cy.screenshot('04-after-account-delete');
  });

  it('cannot sign in to the deleted account', () => {
    cy.visit('/signin');
    cy.contains('label', 'Email').find('input').type(user.email);
    cy.contains('label', 'Password').find('input').type(user.password);
    cy.contains('button', 'Sign in').click();
    cy.get('.auth-card [role="alert"]').should('not.be.empty');
    cy.location('pathname').should('eq', '/signin');
  });
});
