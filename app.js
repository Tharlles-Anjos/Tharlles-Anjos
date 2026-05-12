const STORAGE_KEY = 'agendapro:appointments';
const {
  SERVICES,
  PROFESSIONALS,
  STATUS_LABELS,
  getService,
  getProfessional,
  getAppointmentStart,
  getAppointmentEnd,
  normalizeAppointment,
  validateAppointment,
  filterAppointments,
  calculateMetrics,
  findNextAppointment,
} = window.AgendaScheduler;

const elements = {
  form: document.querySelector('#appointmentForm'),
  appointmentId: document.querySelector('#appointmentId'),
  clientName: document.querySelector('#clientName'),
  clientPhone: document.querySelector('#clientPhone'),
  clientEmail: document.querySelector('#clientEmail'),
  service: document.querySelector('#service'),
  professional: document.querySelector('#professional'),
  date: document.querySelector('#date'),
  time: document.querySelector('#time'),
  status: document.querySelector('#status'),
  notes: document.querySelector('#notes'),
  serviceSummary: document.querySelector('#serviceSummary'),
  formMessage: document.querySelector('#formMessage'),
  formTitle: document.querySelector('#formTitle'),
  cancelEditButton: document.querySelector('#cancelEditButton'),
  searchInput: document.querySelector('#searchInput'),
  statusFilter: document.querySelector('#statusFilter'),
  professionalFilter: document.querySelector('#professionalFilter'),
  appointmentsList: document.querySelector('#appointmentsList'),
  emptyState: document.querySelector('#emptyState'),
  appointmentTemplate: document.querySelector('#appointmentTemplate'),
  metricToday: document.querySelector('#metricToday'),
  metricConfirmed: document.querySelector('#metricConfirmed'),
  metricRevenue: document.querySelector('#metricRevenue'),
  metricAttendance: document.querySelector('#metricAttendance'),
  nextAppointment: document.querySelector('#nextAppointment'),
  nextAppointmentDetail: document.querySelector('#nextAppointmentDetail'),
  seedDataButton: document.querySelector('#seedDataButton'),
  clearDataButton: document.querySelector('#clearDataButton'),
};

let appointments = loadAppointments();

function loadAppointments() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch (error) {
    console.warn('Não foi possível carregar os agendamentos salvos.', error);
    return [];
  }
}

function saveAppointments() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDate(date) {
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', weekday: 'short' }).format(date);
}

function formatDateTime(appointment) {
  const start = getAppointmentStart(appointment);
  const end = getAppointmentEnd(appointment);
  return `${formatDate(start)} · ${appointment.time} às ${end.toTimeString().slice(0, 5)}`;
}

function fillSelects() {
  elements.service.innerHTML = '<option value="">Selecione</option>';
  SERVICES.forEach((service) => {
    elements.service.insertAdjacentHTML('beforeend', `<option value="${service.id}">${service.name}</option>`);
  });

  elements.professional.innerHTML = '<option value="">Selecione</option>';
  elements.professionalFilter.innerHTML = '<option value="todos">Todos</option>';
  PROFESSIONALS.forEach((professional) => {
    elements.professional.insertAdjacentHTML('beforeend', `<option value="${professional.id}">${professional.name}</option>`);
    elements.professionalFilter.insertAdjacentHTML('beforeend', `<option value="${professional.id}">${professional.name}</option>`);
  });
}

function updateServiceSummary() {
  const service = getService(elements.service.value);
  elements.serviceSummary.textContent = service
    ? `${service.name}: ${service.duration} minutos · ${formatCurrency(service.price)}`
    : 'Selecione um serviço para ver duração e valor.';
}

function showMessage(message, type = 'info') {
  elements.formMessage.textContent = message;
  elements.formMessage.dataset.type = type;
}

function getFormData() {
  return normalizeAppointment({
    id: elements.appointmentId.value,
    clientName: elements.clientName.value,
    clientPhone: elements.clientPhone.value,
    clientEmail: elements.clientEmail.value,
    serviceId: elements.service.value,
    professionalId: elements.professional.value,
    date: elements.date.value,
    time: elements.time.value,
    status: elements.status.value,
    notes: elements.notes.value,
    createdAt: appointments.find((appointment) => appointment.id === elements.appointmentId.value)?.createdAt,
  });
}

function resetForm() {
  elements.form.reset();
  elements.appointmentId.value = '';
  elements.status.value = 'pendente';
  elements.formTitle.textContent = 'Cadastrar agendamento';
  elements.cancelEditButton.hidden = true;
  elements.date.value = new Date().toISOString().slice(0, 10);
  updateServiceSummary();
  showMessage('');
}

function handleSubmit(event) {
  event.preventDefault();

  let appointment;
  try {
    appointment = getFormData();
  } catch (error) {
    showMessage(error.message, 'error');
    return;
  }

  const validation = validateAppointment(appointment, appointments);
  if (!validation.valid) {
    showMessage(validation.message, 'error');
    return;
  }

  const currentIndex = appointments.findIndex((current) => current.id === appointment.id);
  if (currentIndex >= 0) {
    appointments[currentIndex] = appointment;
    showMessage('Agendamento atualizado com sucesso.', 'success');
  } else {
    appointments.push(appointment);
    showMessage('Agendamento cadastrado com sucesso.', 'success');
  }

  saveAppointments();
  render();
  setTimeout(resetForm, 700);
}

function renderMetrics() {
  const metrics = calculateMetrics(appointments);
  elements.metricToday.textContent = metrics.today;
  elements.metricConfirmed.textContent = metrics.confirmed;
  elements.metricRevenue.textContent = formatCurrency(metrics.revenue);
  elements.metricAttendance.textContent = `${metrics.attendance}%`;

  const next = findNextAppointment(appointments);
  if (!next) {
    elements.nextAppointment.textContent = 'Nenhum agendamento futuro';
    elements.nextAppointmentDetail.textContent = 'Use o formulário para começar.';
    return;
  }

  const service = getService(next.serviceId);
  const professional = getProfessional(next.professionalId);
  elements.nextAppointment.textContent = `${next.clientName} · ${next.time}`;
  elements.nextAppointmentDetail.textContent = `${formatDateTime(next)} · ${service.name} com ${professional.name}`;
}

function renderAppointments() {
  const filtered = filterAppointments(appointments, {
    query: elements.searchInput.value,
    status: elements.statusFilter.value,
    professional: elements.professionalFilter.value,
  });

  elements.appointmentsList.innerHTML = '';
  elements.emptyState.hidden = filtered.length > 0;

  filtered.forEach((appointment) => {
    const service = getService(appointment.serviceId);
    const professional = getProfessional(appointment.professionalId);
    const card = elements.appointmentTemplate.content.firstElementChild.cloneNode(true);

    card.dataset.id = appointment.id;
    card.querySelector('[data-field="date"]').textContent = formatDate(getAppointmentStart(appointment));
    card.querySelector('[data-field="time"]').textContent = `${appointment.time} - ${getAppointmentEnd(appointment).toTimeString().slice(0, 5)}`;
    card.querySelector('[data-field="clientName"]').textContent = appointment.clientName;
    card.querySelector('[data-field="status"]').textContent = STATUS_LABELS[appointment.status];
    card.querySelector('[data-field="status"]').dataset.status = appointment.status;
    card.querySelector('[data-field="service"]').textContent = service.name;
    card.querySelector('[data-field="professional"]').textContent = `${professional.name} · ${professional.specialty}`;
    card.querySelector('[data-field="contact"]').textContent = [appointment.clientPhone, appointment.clientEmail].filter(Boolean).join(' · ');
    card.querySelector('[data-field="price"]').textContent = formatCurrency(service.price);
    card.querySelector('[data-field="duration"]').textContent = `${service.duration} min`;
    card.querySelector('[data-field="notes"]').textContent = appointment.notes || 'Sem observações.';
    card.querySelector('[data-action="confirm"]').disabled = appointment.status === 'confirmado';
    card.querySelector('[data-action="complete"]').disabled = appointment.status === 'concluido';
    elements.appointmentsList.appendChild(card);
  });
}

function render() {
  renderMetrics();
  renderAppointments();
}

function editAppointment(id) {
  const appointment = appointments.find((current) => current.id === id);
  if (!appointment) return;

  elements.appointmentId.value = appointment.id;
  elements.clientName.value = appointment.clientName;
  elements.clientPhone.value = appointment.clientPhone;
  elements.clientEmail.value = appointment.clientEmail;
  elements.service.value = appointment.serviceId;
  elements.professional.value = appointment.professionalId;
  elements.date.value = appointment.date;
  elements.time.value = appointment.time;
  elements.status.value = appointment.status;
  elements.notes.value = appointment.notes;
  elements.formTitle.textContent = 'Editar agendamento';
  elements.cancelEditButton.hidden = false;
  updateServiceSummary();
  showMessage('Editando agendamento selecionado.', 'info');
  elements.form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function updateAppointmentStatus(id, status) {
  appointments = appointments.map((appointment) =>
    appointment.id === id ? { ...appointment, status, updatedAt: new Date().toISOString() } : appointment,
  );
  saveAppointments();
  render();
}

function deleteAppointment(id) {
  const appointment = appointments.find((current) => current.id === id);
  if (!appointment) return;

  if (window.confirm(`Excluir o agendamento de ${appointment.clientName}?`)) {
    appointments = appointments.filter((current) => current.id !== id);
    saveAppointments();
    render();
  }
}

function handleCardAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const card = button.closest('.appointment-card');
  const id = card.dataset.id;
  const action = button.dataset.action;

  const actions = {
    confirm: () => updateAppointmentStatus(id, 'confirmado'),
    complete: () => updateAppointmentStatus(id, 'concluido'),
    cancel: () => updateAppointmentStatus(id, 'cancelado'),
    edit: () => editAppointment(id),
    delete: () => deleteAppointment(id),
  };

  actions[action]();
}

function seedData() {
  const today = new Date();
  const tomorrow = new Date(today.getTime() + 86400000);
  const dateToday = today.toISOString().slice(0, 10);
  const dateTomorrow = tomorrow.toISOString().slice(0, 10);

  appointments = [
    normalizeAppointment({ clientName: 'Marina Costa', clientPhone: '(11) 98888-1212', clientEmail: 'marina@email.com', serviceId: 'consultoria', professionalId: 'ana', date: dateToday, time: '09:00', status: 'confirmado', notes: 'Prefere atendimento por vídeo.' }),
    normalizeAppointment({ clientName: 'João Pereira', clientPhone: '(21) 97777-3434', clientEmail: 'joao@email.com', serviceId: 'avaliacao', professionalId: 'bruno', date: dateToday, time: '14:30', status: 'pendente', notes: 'Enviar lembrete pela manhã.' }),
    normalizeAppointment({ clientName: 'Cláudia Ramos', clientPhone: '(31) 96666-5656', clientEmail: '', serviceId: 'premium', professionalId: 'carla', date: dateTomorrow, time: '10:00', status: 'confirmado', notes: 'Cliente recorrente.' }),
  ];
  saveAppointments();
  render();
  showMessage('Dados de exemplo carregados.', 'success');
}

function clearData() {
  if (window.confirm('Tem certeza que deseja apagar todos os agendamentos?')) {
    appointments = [];
    saveAppointments();
    render();
    resetForm();
  }
}

function bindEvents() {
  elements.form.addEventListener('submit', handleSubmit);
  elements.service.addEventListener('change', updateServiceSummary);
  elements.cancelEditButton.addEventListener('click', resetForm);
  elements.searchInput.addEventListener('input', renderAppointments);
  elements.statusFilter.addEventListener('change', renderAppointments);
  elements.professionalFilter.addEventListener('change', renderAppointments);
  elements.appointmentsList.addEventListener('click', handleCardAction);
  elements.seedDataButton.addEventListener('click', seedData);
  elements.clearDataButton.addEventListener('click', clearData);
}

fillSelects();
bindEvents();
resetForm();
render();
