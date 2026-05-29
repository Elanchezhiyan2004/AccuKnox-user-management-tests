// export const CREDENTIALS = {
//   username: 'Admin',
//   password: 'admin123',
// };

// export const BASE_URL = 'https://opensource-demo.orangehrmlive.com';

// // Unique enough username to avoid conflicts on the shared demo site
// const timestamp = Date.now().toString().slice(-6);

// export const NEW_USER = {
//   role: 'ESS',
//   employeeNameSearch: 'Peter',      // search keyword for autocomplete
//   status: 'Enabled',
//   username: `accuknox_${timestamp}`,
//   password: 'AccuKnox@123',
// };

// export const UPDATED_USER = {
//   role: 'Admin',
//   status: 'Disabled',
//   username: `accuknox_upd_${timestamp}`,
// };


// utils/testData.ts

export const CREDENTIALS = {
  username: 'Admin',
  password: 'admin123',
};

export const BASE_URL = 'https://opensource-demo.orangehrmlive.com';

// Change RUN_ID any time you need a fresh username (e.g. after a failed run)
export const RUN_ID = '250529c';

export const NEW_USER = {
  role: 'ESS',
  employeeNameSearch: 'Peter',
  status: 'Enabled',
  username: `accuknox_${RUN_ID}`,
  password: 'AccuKnox@123',
};

export const UPDATED_USER = {
  role: 'Admin',
  status: 'Disabled',
  username: `accuknox_upd_${RUN_ID}`,
};