'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const invoke = (operation, payload) => ipcRenderer.invoke('student-profile:database', operation, payload);
contextBridge.exposeInMainWorld('studentProfileDesktop', Object.freeze({
  getCurrentUser: () => invoke('current-user'),
  login: (credentials) => invoke('login', credentials),
  logout: () => invoke('logout'),
  getClasses: () => invoke('classes:get'),
  saveClasses: (classes) => invoke('classes:save', classes),
  exportBackup: () => invoke('backup:export'),
  importBackup: (data) => invoke('backup:import', data)
}));
