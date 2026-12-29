import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { addDays, dateKey } from './theme';

const RETENTION_DAYS = 365;

function retentionCutoff(now = new Date()) {
  const cutoff = new Date(now);
  cutoff.setUTCDate(cutoff.getUTCDate() - RETENTION_DAYS);
  cutoff.setUTCHours(0, 0, 0, 0);
  return cutoff;
}

function storedWorkDate(date) {
  return new Date(`${dateKey(date)}T00:00:00.000Z`);
}

function entryDateForWeek(weekStart) {
  return weekStart < retentionCutoff() ? retentionCutoff() : weekStart;
}

export function subscribeWeekEntries(db, weekStart, onData, onError) {
  const today = new Date();
  const from = entryDateForWeek(new Date(Math.min(+weekStart,+new Date(today.getFullYear(),today.getMonth(),1))));
  const to = new Date(Math.max(+addDays(weekStart,7),+addDays(today,1)));
  const entriesQuery = query(
    collection(db, 'timeEntries'),
    where('workDate', '>=', Timestamp.fromDate(from)),
    where('workDate', '<', Timestamp.fromDate(to)),
    orderBy('workDate', 'desc'),
  );
  return onSnapshot(entriesQuery, (snapshot) => {
    onData(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })));
  }, onError);
}

export function subscribeEmployees(db, onData, onError) {
  return onSnapshot(collection(db, 'employees'), (snapshot) => {
    onData(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })).filter((person) => person.active));
  }, onError);
}

export function subscribeShifts(db, onData, onError) {
  return onSnapshot(collection(db, 'activeShifts'), (snapshot) => {
    onData(snapshot.docs.map((item) => ({ id: item.id, ...item.data({ serverTimestamps: 'estimate' }) })));
  }, onError);
}

export async function startShift(db, employee, task) {
  const shiftRef = doc(db, 'activeShifts', employee.uid);
  await setDoc(shiftRef, {
    employeeId: employee.uid,
    employeeName: employee.name,
    department: employee.department || 'Production',
    task,
    clockedInAt: serverTimestamp(),
  });
}

export async function stopShift(db, employee, shift, request = null) {
  const shiftRef = doc(db, 'activeShifts', employee.uid);
  const newEntry = doc(collection(db, 'timeEntries'));

  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(shiftRef);
    if (!current.exists()) throw new Error('Ээлж олдсонгүй. Аппаа дахин нээгээд оролдоно уу.');
    const currentShift = current.data();
    const startedAt = currentShift.clockedInAt?.toDate?.() || new Date(shift.clockedInAt);
    if (!currentShift.clockedInAt.isEqual(shift.clockedInAt)) throw Error('Ээлж өөрчлөгдсөн байна. Дахин шалгана уу.');
    const endedAt = request?.end || new Date();
    const hours = (endedAt - startedAt) / 3600000;
    if (hours <= 0) throw new Error('Ээлжийн хугацаа хэт богино байна. Түр хүлээгээд дахин оролдоно уу.');
    if (hours > 24) throw new Error('Ээлж 24 цагаас хэтэрсэн байна. Менежертэй холбогдоно уу.');

    transaction.set(newEntry, {
      employeeId: employee.uid,
      employeeName: employee.name,
      task: currentShift.task || 'Office',
      note: request?.reason || '',
      hours,
      workDate: Timestamp.fromDate(storedWorkDate(startedAt)),
      startedAt: currentShift.clockedInAt,
      endedAt: Timestamp.fromDate(endedAt),
      createdAt: serverTimestamp(),
      source: 'clock',
      ...(request ? {status:'pending'} : {}),
    });
    transaction.delete(shiftRef);
  });
}

export async function addManualEntry(db, employee, entry) {
  await addDoc(collection(db, 'timeEntries'), {
    employeeId: employee.uid,
    employeeName: employee.name,
    task: entry.task,
    note: entry.note.trim(),
    hours: entry.hours,
    workDate: Timestamp.fromDate(new Date(`${entry.date}T00:00:00.000Z`)),
    createdAt: serverTimestamp(),
    source: 'manual', status: 'pending',
  });
}

export async function removeEntry(db, entryId) {
  await deleteDoc(doc(db, 'timeEntries', entryId));
}

export async function cleanExpiredEntries(db) {
  const cutoff = Timestamp.fromDate(retentionCutoff());
  let removed = 0;
  // Keep each batch below Firestore's 500-write limit. Repeating the query
  // also lets a manager clear older backlogs gradually on the free plan.
  for (let batchNumber = 0; batchNumber < 12; batchNumber += 1) {
    const expired = query(
      collection(db, 'timeEntries'),
      where('workDate', '<', cutoff),
      orderBy('workDate', 'asc'),
      limit(400),
    );
    const snapshot = await getDocs(expired);
    if (snapshot.empty) break;
    const batch = writeBatch(db);
    snapshot.docs.forEach((item) => batch.delete(item.ref));
    await batch.commit();
    removed += snapshot.size;
    if (snapshot.size < 400) break;
  }
  return removed;
}
