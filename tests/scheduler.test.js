const assert = require('node:assert/strict');
const scheduler = require('../scheduler');

function makeAppointment(overrides = {}) {
  return scheduler.normalizeAppointment({
    clientName: 'Cliente Teste',
    clientPhone: '(11) 99999-9999',
    clientEmail: 'cliente@teste.com',
    serviceId: 'consultoria',
    professionalId: 'ana',
    date: '2026-05-12',
    time: '09:00',
    status: 'confirmado',
    notes: '',
    ...overrides,
  });
}

const first = makeAppointment({ id: 'first' });
const conflicting = makeAppointment({ id: 'conflict', time: '09:30' });
const anotherProfessional = makeAppointment({ id: 'other-pro', professionalId: 'bruno', time: '09:30' });
const outsideBusinessHours = makeAppointment({ id: 'late', time: '17:30', serviceId: 'consultoria' });

assert.equal(scheduler.validateAppointment(first, []).valid, true, 'accepts a valid appointment');
assert.equal(
  scheduler.validateAppointment(conflicting, [first]).message,
  'Este profissional já possui um agendamento nesse intervalo.',
  'rejects overlapping appointments for the same professional',
);
assert.equal(
  scheduler.validateAppointment(anotherProfessional, [first]).valid,
  true,
  'allows the same time for different professionals',
);
assert.equal(
  scheduler.validateAppointment(outsideBusinessHours, []).message,
  'O atendimento precisa acontecer entre 08:00 e 18:00.',
  'rejects appointments that end after business hours',
);

const metrics = scheduler.calculateMetrics([
  first,
  makeAppointment({ id: 'pending', status: 'pendente', serviceId: 'retorno', time: '11:00' }),
  makeAppointment({ id: 'done', status: 'concluido', serviceId: 'avaliacao', time: '12:00' }),
  makeAppointment({ id: 'canceled', status: 'cancelado', serviceId: 'premium', time: '14:00' }),
], new Date('2026-05-12T08:00:00'));

assert.deepEqual(metrics, { today: 3, confirmed: 1, revenue: 340, attendance: 50 });

const filtered = scheduler.filterAppointments([first], { query: 'consultoria', status: 'todos', professional: 'todos' });
assert.equal(filtered.length, 1, 'filters by service name');

console.log('Todos os testes do scheduler passaram.');
