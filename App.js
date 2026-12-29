import React, { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { Icon } from './src/Art';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import Store from './src/Store';
import {disablePush} from './src/Push';
import {distance,validZone} from './src/zone';
import { doc, runTransaction, getDocFromServer, updateDoc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, firebaseConfigured, googleLogin } from './src/firebase';
import {
  addManualEntry,
  cleanExpiredEntries,
  removeEntry,
  startShift,
  stopShift,
  subscribeEmployees,
  subscribeShifts,
  subscribeWeekEntries,
} from './src/data';
import {
  addDays,
  C,
  dateKey,
  formatDate,
  formatHours,
  formatTimer,
  startOfDay,
  startOfWeek,
  weekLabel,
} from './src/theme';

const DEMO_KEY = 'mongolian-cashmere-time-demo-v1';
const SHOP_GEOFENCE_KEY = 'mongolian-cashmere-shop-geofence-v1';
const DEFAULT_GEOFENCE = { latitude: 47.9184, longitude: 106.9177, radiusMeters: 100 };
const DEMO_PEOPLE = [
  { uid: 'demo-nomin', name: 'Э. Номин', department: 'ReceiveGoods', role: 'Manager', active: true },
  { uid: 'demo-anu', name: 'Т. Ану', department: 'CleanFloor', role: 'Production', active: true },
  { uid: 'demo-enkhjin', name: 'Б. Энхжин', department: 'Labels', role: 'Production', active: true },
  { uid: 'demo-munkh', name: 'Б. Мөнхбаяр', department: 'PrepareGoods', role: 'Production', active: true },
  { uid: 'demo-saraa', name: 'Ц. Сарангэрэл', department: 'TidyStorage', role: 'Operations', active: true },
];

function makeDemoEntries() {
  const monday = startOfWeek();
  const samples = [
    { id: 'sample-1', employeeId: 'demo-nomin', employeeName: 'Э. Номин', task: 'ReceiveGoods', note: 'Шинэ бараа хүлээн авсан', hours: 4.5, workDate: addDays(monday, 0), source: 'manual' },
    { id: 'sample-2', employeeId: 'demo-nomin', employeeName: 'Э. Номин', task: 'TidyStorage', note: 'Агуулах эмхэлсэн', hours: 3.5, workDate: addDays(monday, 1), source: 'manual' },
    { id: 'sample-3', employeeId: 'demo-anu', employeeName: 'Т. Ану', task: 'CleanFloor', note: '', hours: 6.25, workDate: addDays(monday, 2), source: 'manual' },
    { id: 'sample-4', employeeId: 'demo-munkh', employeeName: 'Б. Мөнхбаяр', task: 'PrepareGoods', note: 'Захиалга бэлтгэсэн', hours: 5, workDate: addDays(monday, 3), source: 'manual' },
    { id: 'sample-5', employeeId: 'demo-enkhjin', employeeName: 'Б. Энхжин', task: 'Labels', note: '', hours: 4.75, workDate: addDays(monday, 3), source: 'manual' },
    { id: 'sample-6', employeeId: 'demo-saraa', employeeName: 'Ц. Сарангэрэл', task: 'TidyStorage', note: '', hours: 4, workDate: addDays(monday, 4), source: 'manual' },
  ];
  // Keep the demo useful on any day without showing future attendance.
  const today = startOfDay();
  const mine = [7.5, 8, 6.75, 8, 7.25];
  for (let offset = -7; offset <= 4; offset++) {
    const day = addDays(monday, offset);
    if (day > today || day.getDay() === 0 || day.getDay() === 6) continue;
    const hours = day.getTime() === today.getTime() ? 2.25 : mine[day.getDay() - 1];
    const logged = totalHours(samples.filter(e => e.employeeId === 'demo-nomin' && entryDay(e) === dateKey(day)));
    if (hours > logged) samples.push({
      id: 'sample-day-' + offset, employeeId: 'demo-nomin', employeeName: 'Э. Номин',
      task: offset % 2 ? 'ReceiveGoods' : 'Labels', note: offset % 2 ? 'Утасны чанар шалгасан' : 'Ороолтын захиалга',
      hours: hours - logged, workDate: day, source: 'manual',
    });
  }
  return samples.filter(e => e.workDate <= today);
}

const DEMO_SHIFTS = [
  { id: 'demo-anu', employeeId: 'demo-anu', employeeName: 'Т. Ану', department: 'CleanFloor', task: 'CleanFloor', clockedInAt: Date.now() - 1000 * 60 * 60 * 2 - 1000 * 60 * 14 },
];

function valueDate(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate();
  return new Date(value);
}

function entryDay(entry) {
  return dateKey(valueDate(entry.workDate));
}

function pruneDemoEntries(entries) {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - 365);
  cutoff.setUTCHours(0, 0, 0, 0);
  return entries.filter((entry) => valueDate(entry.workDate) >= cutoff);
}

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2).map((word) => word[0]).join('').toUpperCase();
}

function totalHours(entries) {
  return entries.reduce((sum, entry) => sum + Number(entry.hours || 0), 0);
}

function activeHoursForWeek(shift, selectedWeek, now) {
  if (!shift || selectedWeek.toDateString() !== startOfWeek().toDateString()) return 0;
  const startedAt = valueDate(shift.clockedInAt);
  if (!startedAt) return 0;
  const start = Math.max(startedAt.getTime(), selectedWeek.getTime());
  const end = Math.min(now, addDays(selectedWeek, 7).getTime());
  return Math.max(0, (end - start) / 3600000);
}

function niceError(error) {
  const code = error?.code || '';
  if (code.includes('wrong-password') || code.includes('invalid-credential')) return 'Цахим шуудангийн хаяг эсвэл нууц үг буруу байна.';
  if (code.includes('user-not-found')) return 'Энэ хаягаар бүртгүүлсэн ажилтан олдсонгүй.';
  if (code.includes('invalid-email')) return 'Цахим шуудангийн хаягаа шалгана уу.';
  if (code.includes('too-many-requests')) return 'Хэт олон удаа оролдлоо. Түр хүлээгээд дахин оролдоно уу.';
  if (code.includes('user-disabled')) return 'Таны эрх идэвхгүй байна. Удирдлагадаа хандана уу.';
  if (code.includes('network')) return 'Интернэт холболтоо шалгаад дахин оролдоно уу.';
  if (code.includes('permission-denied')) return 'Танд компанийн цагийн бүртгэлд нэвтрэх эрх байхгүй байна.';
  return !code && /[А-Яа-яӨөҮү]/.test(error?.message) ? error.message : 'Алдаа гарлаа. Дахин оролдоно уу.';
}

function BrandMark({ small = false }) {
  return (
    <View style={[styles.brandMark, small && styles.brandMarkSmall]}>
      <View style={styles.brandThread} />
      <Text style={[styles.brandLetter, small && styles.brandLetterSmall]}>М</Text>
    </View>
  );
}

function LogoLockup({ compact = false }) {
  return (
    <View style={styles.logoLockup}>
      <BrandMark small={compact} />
      <View>
        <Text style={[styles.brandName, compact && styles.brandNameCompact]}>Mongolian Cashmere</Text>
        <Text style={styles.brandSub}>ЦАГИЙН БҮРТГЭЛ</Text>
      </View>
    </View>
  );
}

function Pill({ children, tone = 'sage' }) {
  const tones = {
    sage: { bg: C.mint, fg: C.forest },
    cream: { bg: '#FFFFFF24', fg: C.white },
    camel: { bg: C.camelLight, fg: '#8A5E35' },
    rust: { bg: C.rustLight, fg: C.rust },
    blue: { bg: C.blueLight, fg: '#526E77' },
  };
  return (
    <View style={[styles.pill, { backgroundColor: tones[tone].bg }]}>
      <Text style={[styles.pillText, { color: tones[tone].fg }]}>{children}</Text>
    </View>
  );
}

function PrimaryButton({ title, onPress, disabled, style, textStyle, icon }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.primaryButton, style, disabled && styles.buttonDisabled, pressed && !disabled && styles.buttonPressed]}
    >
      {icon ? <Icon name={icon} size={16} color={C.forest} /> : null}
      <Text style={[styles.primaryButtonText, textStyle]}>{title}</Text>
    </Pressable>
  );
}

function SectionTitle({ title, action, onAction }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action ? <Pressable onPress={onAction} hitSlop={10}><Text style={styles.textAction}>{action}</Text></Pressable> : null}
    </View>
  );
}

function BottomNav({ activeTab, onChange }) {
  const tabs = [
    { id: 'home', label: 'Нүүр' },
    { id: 'time', label: 'Ирц' },
    { id: 'team', label: 'Байгууллага' },
  ];
  return (
    <View style={styles.bottomNav}>
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <Pressable key={tab.id} onPress={() => onChange(tab.id)} style={styles.navItem} accessibilityRole="tab" accessibilityState={{ selected: active }}>
            <View style={[styles.navIconWrap, active && styles.navIconWrapActive]}>
              <Icon name={tab.id} color={active ? C.forest : C.muted} />
            </View>
            <Text style={[styles.navLabel, active && styles.navLabelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function WeekSwitcher({ week, onChange }) {
  const nextWeek = addDays(week, 7);
  const isCurrentOrFuture = nextWeek > startOfWeek();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 365);
  const cannotGoBack = week <= startOfDay(cutoff);
  return (
    <View style={styles.weekSwitcher}>
      <Pressable accessibilityRole="button" accessibilityLabel="Өмнөх долоо хоног" onPress={() => onChange(addDays(week, -7))} disabled={cannotGoBack} style={[styles.weekArrow, cannotGoBack && styles.weekArrowDisabled]}>
        <Text style={styles.weekArrowText}>‹</Text>
      </Pressable>
      <View style={styles.weekNameWrap}>
        <Text style={styles.weekName}>{weekLabel(week)}</Text>
        {week.toDateString() === startOfWeek().toDateString() ? <Text style={styles.weekThisLabel}>ЭНЭ ДОЛОО ХОНОГ</Text> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Дараагийн долоо хоног" onPress={() => onChange(nextWeek)} disabled={isCurrentOrFuture} style={[styles.weekArrow, isCurrentOrFuture && styles.weekArrowDisabled]}>
        <Text style={styles.weekArrowText}>›</Text>
      </Pressable>
    </View>
  );
}

function LoginScreen({ onLogin, busy, error, onForgot }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  return (
    <SafeAreaView style={styles.loginRoot}>
      <StatusBar barStyle="dark-content" backgroundColor={C.cream} />
      <View style={styles.loginHeader}><LogoLockup /></View>
      <View style={styles.loginCard}>
        <View style={styles.loginEyebrow}><View style={styles.eyebrowDot} /><Text style={styles.eyebrowText}>АЖИЛТНЫ БҮРТГЭЛ</Text></View>
        <Text style={styles.loginTitle}>Сайн байна уу?</Text>
        <Text style={styles.loginCopy}>«Mongolian Cashmere» компанийн ажилтны эрхээр нэвтэрнэ үү.</Text>
        {Platform.OS === 'web' ? <>
          <Text style={styles.loginCopy}>Анх нэвтрэхэд таны нэр, имэйл хаяг менежерт очно. Зөвшөөрөл авсны дараа дахин нэвтэрнэ үү.</Text>
          {error ? <Text accessibilityRole="alert" style={styles.formError}>{error}</Text> : null}
          <PrimaryButton title={busy ? 'Нэвтэрч байна…' : 'Google-ээр нэвтрэх'} disabled={busy} onPress={() => onLogin()} style={styles.loginButton} />
        </> : <>
        <Text style={styles.fieldLabel}>АЖЛЫН ЦАХИМ ШУУДАН</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="Цахим шуудангийн хаяг"
          placeholderTextColor={C.faint}
          style={styles.input}
        />
        <Text style={styles.fieldLabel}>НУУЦ ҮГ</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="Нууц үгээ оруулна уу"
          placeholderTextColor={C.faint}
          style={styles.input}
          onSubmitEditing={() => onLogin(email.trim(), password)}
        />
        {error ? <Text accessibilityRole="alert" style={styles.formError}>{error}</Text> : null}
        <PrimaryButton title={busy ? 'Нэвтэрч байна…' : 'Нэвтрэх'} disabled={busy || !email || !password} onPress={() => onLogin(email.trim(), password)} style={styles.loginButton} />
        <Pressable onPress={() => onForgot(email.trim())} style={styles.forgotButton}>
          <Text style={styles.textAction}>Нууц үгээ мартсан уу?</Text>
        </Pressable>
        </>}
      </View>
      <Text style={styles.loginFoot}>Зөвхөн «Mongolian Cashmere» компанийн ажилтнуудад зориулав.</Text>
    </SafeAreaView>
  );
}

function AddTimeModal({ visible, initialTask, onClose, onSave, busy, error }) {
  const [date, setDate] = useState(dateKey(new Date()));
  const [hours, setHours] = useState('');
  const [task, setTask] = useState(initialTask);
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (visible) {
      setDate(dateKey(new Date()));
      setHours('');
      setTask(initialTask);
      setNote('');
      setLocalError('');
    }
  }, [visible, initialTask]);

  const submit = async () => {
    const normalizedDate = date.trim();
    const parsed = new Date(`${normalizedDate}T12:00:00`);
    const numericHours = Number(hours.trim().replace(',', '.'));
    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - 365);
    cutoff.setUTCHours(0, 0, 0, 0);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate) || Number.isNaN(parsed.getTime()) || dateKey(parsed) !== normalizedDate) {
      setLocalError('Огноог он-сар-өдөр гэсэн дарааллаар оруулна уу. Жишээ нь 2026-12-18.');
      return;
    }
    const storedDay = new Date(`${normalizedDate}T00:00:00.000Z`);
    if (startOfDay(parsed) > startOfDay() || storedDay < cutoff) {
      setLocalError('Өнөөдрийг оролцуулан сүүлийн 365 хоногоос огноо сонгоно уу.');
      return;
    }
    if (!Number.isFinite(numericHours) || numericHours < 0.01 || numericHours > 24) {
      setLocalError('Ажилласан цагаа 0.01–24 цагийн хооронд оруулна уу.');
      return;
    }
    setLocalError('');
    await onSave({ date: normalizedDate, hours: Math.round(numericHours * 100) / 100, task, note });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.modalScrim} onPress={onClose} />
        <View style={styles.modalSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.modalTitleRow}>
            <View><Text style={styles.modalEyebrow}>МИНИЙ ЦАГ</Text><Text style={styles.modalTitle}>Цагийн хүсэлт</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Хаах" onPress={onClose} style={styles.closeButton}><Text style={styles.closeText}>×</Text></Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
          <View style={styles.formRow}>
            <View style={styles.formHalf}>
              <Text style={styles.fieldLabel}>ОГНОО</Text>
              <TextInput accessibilityLabel="Огноо" value={date} onChangeText={setDate} placeholder="ЖЖЖЖ-СС-ӨӨ" autoCapitalize="none" style={styles.input} />
            </View>
            <View style={styles.formHalf}>
              <Text style={styles.fieldLabel}>АЖИЛЛАСАН ЦАГ</Text>
              <TextInput accessibilityLabel="Ажилласан цаг" value={hours} onChangeText={setHours} placeholder="Жишээ нь 7.5" keyboardType="decimal-pad" style={styles.input} />
            </View>
          </View>
          <Text style={styles.fieldLabel}>ТАЙЛБАР <Text style={styles.optionalLabel}>ЗААВАЛ БИШ</Text></Text>
          <TextInput accessibilityLabel="Тайлбар" value={note} onChangeText={setNote} placeholder="Та ямар ажил хийсэн бэ?" placeholderTextColor={C.faint} style={[styles.input, styles.noteInput]} maxLength={120} />
          <Text style={styles.retentionHint}>Цагийн бүртгэлийг нэг жил хадгална.</Text>
          {localError || error ? <Text accessibilityRole="alert" style={styles.formError}>{localError || error}</Text> : null}
          <PrimaryButton title={busy ? 'Хадгалж байна…' : 'Илгээх'} onPress={submit} disabled={busy} style={styles.saveButton} /></ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function App() {
  const [employee, setEmployee] = useState(null);
  const [authReady, setAuthReady] = useState(!firebaseConfigured);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [week, setWeek] = useState(startOfWeek());
  const [entries, setEntries] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const selectedTask = 'Shift';
  const [now, setNow] = useState(Date.now());
  const calendarDay=dateKey(now);
  const [addModal, setAddModal] = useState(false);
  const [savingEntry, setSavingEntry] = useState(false);
  const [entryError, setEntryError] = useState('');
  const [notice, setNotice] = useState('');
  const [demoReady, setDemoReady] = useState(false);
  const [clockBusy, setClockBusy] = useState(false);
  const [departure,setDeparture] = useState(null);

  const demoMode = !firebaseConfigured;

  useEffect(() => {
    if (!firebaseConfigured) {
      let mounted = true;
      AsyncStorage.getItem(DEMO_KEY).then((saved) => {
        if (!mounted) return;
        if (saved) {
          const data = JSON.parse(saved);
          const samples = makeDemoEntries();
          setEntries(pruneDemoEntries((data.entries || []).map((entry) => {
            const sample = samples.find(item => item.id === entry.id);
            const person = DEMO_PEOPLE.find(item => item.uid === entry.employeeId);
            return { ...entry, employeeName: person?.name || entry.employeeName,
              note: sample?.note ?? entry.note, workDate: valueDate(entry.workDate) };
          })));
          setShifts(data.shifts || DEMO_SHIFTS);
        } else {
          const initialEntries = makeDemoEntries();
          setEntries(initialEntries);
          setShifts(DEMO_SHIFTS);
          AsyncStorage.setItem(DEMO_KEY, JSON.stringify({ entries: initialEntries, shifts: DEMO_SHIFTS }));
        }
        setEmployees(DEMO_PEOPLE);
        setEmployee(DEMO_PEOPLE[Platform.OS==='web' && window.location.hash!=='#manager'?2:0]);
        setDemoReady(true);
      }).catch(() => {
        const initialEntries = makeDemoEntries();
        setEntries(initialEntries);
        setShifts(DEMO_SHIFTS);
        setEmployees(DEMO_PEOPLE);
        setEmployee(DEMO_PEOPLE[Platform.OS==='web' && window.location.hash!=='#manager'?2:0]);
        setDemoReady(true);
      });
      return () => { mounted = false; };
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setEmployee(null);
        setAuthReady(true);
        return;
      }
      try {
        const profile = await runTransaction(db, async transaction => {
          const ref = doc(db, 'employees', user.uid);
          const existing = await transaction.get(ref);
          if (existing.exists()) return existing.data();
          const email = user.email;
          if (!user.emailVerified || !email || Platform.OS !== 'web') return null;
          const request = doc(db,'accessRequests',user.uid);
          const prior = await transaction.get(request);
          const invite = email.endsWith('@gmail.com') ? doc(db, 'staffInvites', email) : null;
          const pending = invite && await transaction.get(invite);
          if (!pending?.exists()) {
            if(!prior.exists())transaction.set(request,{
              name:(user.displayName || email.split('@')[0]).slice(0,80),email,requestedAt:serverTimestamp()
            });
            return {waiting:true};
          }
          const staff = {name: pending.data().name, email, role:'employee', active:true};
          transaction.set(ref, staff);
          transaction.delete(invite);
          if(prior.exists())transaction.delete(request);
          return staff;
        });
        if (auth.currentUser?.uid !== user.uid) return;
        if (!profile?.active) {
          await signOut(auth);
          setLoginError(profile?.waiting ? 'Нэвтрэх хүсэлт менежерт очсон. Зөвшөөрөл авсны дараа дахин нэвтэрнэ үү.' : 'Таны ажилтны эрх идэвхгүй байна. Удирдлагадаа хандана уу.');
          setEmployee(null);
        } else {
          setEmployee({ uid: user.uid, ...profile });
          setLoginError('');
        }
      } catch (error) {
        setLoginError(niceError(error));
        setEmployee(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!demoMode || !demoReady) return;
    AsyncStorage.setItem(DEMO_KEY, JSON.stringify({ entries: pruneDemoEntries(entries), shifts })).catch(() => {});
  }, [demoMode, demoReady, entries, shifts]);

  useEffect(() => {
    if (!firebaseConfigured || !employee) return undefined;
    const unsubEntries = subscribeWeekEntries(db, week, setEntries, (error) => setNotice(niceError(error)));
    const unsubEmployees = subscribeEmployees(db, setEmployees, (error) => setNotice(niceError(error)));
    const unsubShifts = subscribeShifts(db, setShifts, (error) => setNotice(niceError(error)));
    return () => { unsubEntries(); unsubEmployees(); unsubShifts(); };
  }, [employee?.uid, week.getTime(),calendarDay]);

  useEffect(() => {
    if (!firebaseConfigured || !employee) return;
    if (employee.role?.toLowerCase() !== 'manager' && employee.role?.toLowerCase() !== 'owner') return undefined;
    let mounted = true;
    let running = false;
    const cleanupKey = `mongolian-cashmere-retention-check-${employee.uid}`;
    const runCleanup = async () => {
      if (running) return;
      running = true;
      try {
        const lastRun = Number(await AsyncStorage.getItem(cleanupKey) || 0);
        if (Date.now() - lastRun < 12 * 60 * 60 * 1000) return;
        const removed = await cleanExpiredEntries(db);
        await AsyncStorage.setItem(cleanupKey, String(Date.now()));
        if (removed && mounted) setNotice(`Хадгалах хугацаа дууссан ${removed} бүртгэлийг устгалаа.`);
      } catch {
        // A later foreground session can retry the cleanup.
      } finally {
        running = false;
      }
    };
    runCleanup();
    const foregroundListener = AppState.addEventListener('change', (state) => {
      if (state === 'active') runCleanup();
    });
    return () => { mounted = false; foregroundListener.remove(); };
  }, [employee?.uid]);

  const activeShift = shifts.find((shift) => shift.id === employee?.uid || shift.employeeId === employee?.uid) || null;
  const shiftKey = activeShift ? employee.uid + ':' + +valueDate(activeShift.clockedInAt) : '';
  useEffect(()=>{setDeparture(null)},[shiftKey]);
  const currentWeekEntries = useMemo(() => entries.filter((entry) => {
    const date = valueDate(entry.workDate);
    return (!entry.status||entry.status==='approved') && date && date >= week && date < addDays(week, 7);
  }), [entries, week]);
  const ownEntries = useMemo(() => currentWeekEntries.filter((entry) => entry.employeeId === employee?.uid), [currentWeekEntries, employee?.uid]);
  const weekTotal = totalHours(ownEntries) + activeHoursForWeek(activeShift, week, now);
  const todayKey = dateKey(new Date());
  const todayEntries = ownEntries.filter((entry) => entryDay(entry) === todayKey);

  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), activeShift?1000:30000);
    const refresh=()=>setNow(Date.now());
    if(Platform.OS==='web')document.addEventListener('visibilitychange',refresh);
    return () => {
      clearInterval(timer);
      if(Platform.OS==='web')document.removeEventListener('visibilitychange',refresh);
    };
  }, [activeShift]);

  const doLogin = async (email, password) => {
    setLoginBusy(true);
    setLoginError('');
    try {
      if (Platform.OS === 'web') await googleLogin();
      else await signInWithEmailAndPassword(auth, email, password);
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user') setLoginError(
        error.code === 'auth/popup-blocked' ? 'Хөтөч дээрээ шинэ цонх нээхийг зөвшөөрөөд дахин оролдоно уу.' : niceError(error));
    } finally {
      setLoginBusy(false);
    }
  };

  const forgotPassword = async (email) => {
    const notify = (title, message) => Platform.OS === 'web'
      ? setLoginError(title + ' ' + message)
      : Alert.alert(title, message, [{ text: 'За' }]);
    if (!email) {
      notify('Ажлын цахим шуудангийн хаягаа оруулна уу', 'Хаягаа оруулаад «Нууц үгээ мартсан уу?» дээр дахин дарна уу.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      notify('Нууц үг сэргээх холбоос илгээлээ', 'Цахим шуудангаа шалгана уу.');
    } catch (error) {
      notify('Холбоос илгээж чадсангүй', niceError(error));
    }
  };

  const [shop,setShop]=useState(null);
  const [point,setPoint]=useState(null);
  const manager=['manager','Manager'].includes(employee?.role);
  useEffect(()=>{
    setShop(null);setPoint(null);
    if(!employee)return;
    if(demoMode){
      AsyncStorage.getItem(SHOP_GEOFENCE_KEY).then(raw=>setShop(raw?JSON.parse(raw):{...DEFAULT_GEOFENCE,schedule:{},news:''}));
      return;
    }
    return onSnapshot(doc(db,'settings','shop'),snap=>setShop(snap.data()||null),()=>setShop(null));
  },[employee?.uid]);
  async function saveShop(next){
    if(!manager||!validZone(next))throw Error('Байршил болон радиусаа шалгана уу.');
    if(demoMode)await AsyncStorage.setItem(SHOP_GEOFENCE_KEY,JSON.stringify(next));
    else await setDoc(doc(db,'settings','shop'),next);
    setShop(next);setNotice('Тохиргоог хадгаллаа.');
  }
  async function locate(){
    if(Platform.OS==='web'&&demoMode){
      const p={latitude:47.91861,longitude:106.9177};setPoint(p);return p;
    }
    setPoint(null);
    if((await Location.requestForegroundPermissionsAsync()).status!=='granted')throw Error('Байршлын зөвшөөрөл шаардлагатай.');
    const {coords:{latitude,longitude}}=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.High});
    const p={latitude,longitude};setPoint(p);return p;
  }
  const requests=entries.filter(e=>e.status==='pending'&&(manager||e.employeeId===employee?.uid));
  const monthEntries=entries.filter(e=>e.employeeId===employee?.uid&&(!e.status||e.status==='approved')&&entryDay(e).slice(0,7)===todayKey.slice(0,7));
  async function decide(entry,status){
    if(!manager)return;
    try{
      if(demoMode)setEntries(prev=>prev.map(e=>e.id===entry.id?{...e,status}:e));
      else await updateDoc(doc(db,'timeEntries',entry.id),{status});
    }catch(e){setNotice(niceError(e))}
  }
  const clockAction = async (request = null) => {
    if (!employee || clockBusy) return;
    if (request && (!activeShift || request.key!==shiftKey)) return;
    setClockBusy(true);
    setNotice('');
    try {
      if (activeShift) {
        if (!request) {
          const end = new Date();
          try {
            await verifyArrivalLocation();
          } catch (error) {
            if (!error.locationWarning) throw error;
            setDeparture({key:shiftKey,end,reason:error.message});
            return;
          }
        }
        if (demoMode) {
          const startedAt = new Date(activeShift.clockedInAt);
          const endedAt = request?.end || new Date();
          const hours = (endedAt - startedAt) / 3600000;
          const entry = {
            id: `entry-${Date.now()}`,
            employeeId: employee.uid,
            employeeName: employee.name,
            task: activeShift.task,
            note: request?.reason || '',
            ...(request ? {status:'pending'} : {}),
            hours,
            workDate: startOfDay(startedAt),
            startedAt,
            endedAt,
            source: 'clock',
          };
          setEntries((previous) => [entry, ...previous]);
          setShifts((previous) => previous.filter((shift) => shift.employeeId !== employee.uid && shift.id !== employee.uid));
        } else {
          await stopShift(db, employee, activeShift, request);
        }
        setDeparture(null);
        setNotice(request?'Хүсэлт илгээлээ. Менежер зөвшөөрсний дараа цагт нэмэгдэнэ.':'Ээлжийн цагийг хадгаллаа.');
      } else if (demoMode) {
        const inside = await verifyArrivalLocation();
        if (!inside) return;
        setShifts((previous) => [...previous, {
          id: employee.uid,
          employeeId: employee.uid,
          employeeName: employee.name,
          department: employee.department,
          task: selectedTask,
          clockedInAt: Date.now(),
        }]);
        setNotice('');
      } else {
        const inside = await verifyArrivalLocation();
        if (!inside) return;
        await startShift(db, employee, selectedTask);
        setNotice('');
      }
    } catch (error) {
      const message=error.code==='permission-denied'?'Цаг хадгалагдсангүй. Ээлжийн огноо, үргэлжилсэн хугацааг шалгаад менежертэй холбогдоно уу.':niceError(error);
      if(request)setDeparture({...request,error:message});
      else setNotice(message);
    } finally {
      setClockBusy(false);
    }
  };

  const verifyArrivalLocation = async () => {
    let p;
    try {p=await locate()} catch(error){
      throw Object.assign(Error(niceError(error)),{locationWarning:true});
    }
    const zone=demoMode?shop:(await getDocFromServer(doc(db,'settings','shop'))).data();
    if(!validZone(zone))throw Error('Менежер дэлгүүрийн байршлыг тохируулаагүй байна.');
    const meters=distance(zone,p);
    if(!(meters<=zone.radiusMeters))throw Object.assign(Error('Та зөвшөөрөгдсөн бүсээс гадна байна. Дэлгүүрээс '+Math.ceil(meters)+' м зайтай байна.'),{locationWarning:true});
    return true;
  };

  const saveManualEntry = async (entry) => {
    setSavingEntry(true);
    setEntryError('');
    try {
      if (demoMode) {
        setEntries((previous) => [{
          id: `entry-${Date.now()}`,
          employeeId: employee.uid,
          employeeName: employee.name,
          ...entry,
          workDate: new Date(`${entry.date}T12:00:00`),
          source: 'manual', status: 'pending',
        }, ...previous]);
      } else {
        await addManualEntry(db, employee, entry);
      }
      setAddModal(false);
      setWeek(startOfWeek(new Date(`${entry.date}T12:00:00`)));
      setActiveTab('time');
      setNotice('Хүсэлт илгээлээ.');
    } catch (error) {
      setEntryError(niceError(error));
    } finally {
      setSavingEntry(false);
    }
  };

  const deleteTimeEntry = (entry) => {
    Alert.alert('Энэ бүртгэлийг устгах уу?', 'Энэ хугацааг таны нийт ажилласан цагаас хасна.', [
      { text: 'Болих', style: 'cancel' },
      {
        text: 'Устгах',
        style: 'destructive',
        onPress: async () => {
          try {
            if (demoMode) setEntries((previous) => previous.filter((item) => item.id !== entry.id));
            else await removeEntry(db, entry.id);
            setNotice('Цагийн бүртгэлийг устгалаа.');
          } catch (error) {
            setNotice(niceError(error));
          }
        },
      },
    ]);
  };

  const handleSignOut = () => {
    if(!demoMode && Platform.OS==='web'){
      if(window.confirm('Бүртгэлээс гарах уу?')){
        disablePush(employee.uid).catch(()=>{});
        signOut(auth);
      }
      return;
    }
    if (demoMode) {
      Alert.alert('Туршилтын горим', 'Та жишээ мэдээлэлтэй ажиллаж байна. Өөрчлөлт компанийн бүртгэлд орохгүй.', [{ text: 'За' }]);
      return;
    }
    Alert.alert('Бүртгэлээс гарах уу?', 'Та ажлын цахим шуудангийн хаягаараа дахин нэвтэрч болно.', [
      { text: 'Болих', style: 'cancel' },
      { text: 'Гарах', style: 'destructive', onPress: () => signOut(auth) },
    ]);
  };

  const switchTab = (tab) => {
    if (tab === 'home') setWeek(startOfWeek());
    setNotice('');
    setActiveTab(tab);
  };

  if (!authReady || (demoMode && !demoReady)) {
    return <SafeAreaView style={styles.loadingRoot}><StatusBar barStyle="dark-content" backgroundColor={C.cream} /><ActivityIndicator size="large" color={C.forest} /><Text style={styles.loadingText}>Цагийн бүртгэлийг нээж байна…</Text></SafeAreaView>;
  }

  if (firebaseConfigured && !employee) {
    return <LoginScreen onLogin={doLogin} busy={loginBusy} error={loginError} onForgot={forgotPassword} />;
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.cream} />
      {notice?<Pressable onPress={()=>setNotice('')} style={styles.notice}><Text style={styles.noticeText}>{notice} ×</Text></Pressable>:null}
      <Store key={employee.uid} {...{employee,employees,shifts,shop,point,manager,saveShop,locate,clockAction,clockBusy,activeShift,week,setWeek,ownEntries,weekTotal,now,activeTab,switchTab,demoMode,handleSignOut,setNotice}}
        initial={DEFAULT_GEOFENCE} {...{requests,decide,monthEntries}} onAdd={()=>{setEntryError('');setAddModal(true)}} onDelete={deleteTimeEntry}
        weekControl={<WeekSwitcher week={week} onChange={setWeek}/>}/>
      <BottomNav activeTab={activeTab} onChange={switchTab} />
      {departure && <Modal visible transparent animationType="slide" onRequestClose={()=>!clockBusy&&setDeparture(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalScrim}/>
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle}/>
            <Text style={styles.modalTitle}>Явах цагийн хүсэлт илгээх үү?</Text>
            <Text style={styles.loginCopy}>{departure.reason}</Text>
            <Text style={styles.loginCopy}>Хүсэлт илгээвэл ээлж {formatDate(departure.end,'time')}-д дуусна. Менежер зөвшөөрсний дараа ажлын цагт нэмэгдэнэ. Болиход ээлж үргэлжилнэ.</Text>
            {!!departure.error&&<Text style={styles.formError}>{departure.error}</Text>}
            <PrimaryButton disabled={clockBusy} title={clockBusy?'Илгээж байна…':'Хүсэлт илгээх'} onPress={()=>clockAction(departure)} style={styles.loginButton}/>
            <Pressable disabled={clockBusy} style={styles.forgotButton} onPress={()=>setDeparture(null)}><Text style={styles.textAction}>Болих</Text></Pressable>
          </View>
        </View>
      </Modal>}
      <AddTimeModal visible={addModal} initialTask={selectedTask} onClose={() => setAddModal(false)} onSave={saveManualEntry} busy={savingEntry} error={entryError} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.cream },
  loadingRoot: { flex: 1, backgroundColor: C.cream, alignItems: 'center', justifyContent: 'center' },
  loadingText: { color: C.muted, marginTop: 12, fontSize: 14 },
  topBar: { minHeight: 64, paddingHorizontal: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  profileAvatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.mint, borderWidth: 2, borderColor: C.sage, alignItems: 'center', justifyContent: 'center' },
  profileAvatarText: { color: C.forest, fontWeight: '800', fontSize: 13 },
  greetingText: { color: C.muted, fontSize: 12, fontWeight: '600' },
  profileName: { color: C.ink, fontSize: 19, fontWeight: '800', marginTop: 1 },
  logoLockup: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: C.forest, overflow: 'hidden' },
  brandMarkSmall: { width: 36, height: 36, borderRadius: 12 },
  brandThread: { position: 'absolute', width: 55, height: 1, backgroundColor: '#FFFFFF45', transform: [{ rotate: '-42deg' }] },
  brandLetter: { color: C.white, fontSize: 21, fontWeight: '700', letterSpacing: -1 },
  brandLetterSmall: { fontSize: 18 },
  brandName: { color: C.ink, fontSize: 12, fontWeight: '800', letterSpacing: 1.15 },
  brandNameCompact: { fontSize: 11, letterSpacing: 1 },
  brandSub: { color: C.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1.7, marginTop: 3 },
  avatarButton: { width: 36, height: 36, borderRadius: 20, backgroundColor: C.camelLight, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E9D7C4' },
  avatarText: { color: '#805B3A', fontSize: 12, fontWeight: '800' },
  demoRibbonText: { marginLeft: 'auto', marginRight: 10, backgroundColor: C.mint, color: C.forestLight, fontSize: 11, fontWeight: '600', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10, overflow: 'hidden' },
  notice: { marginHorizontal: 22, marginBottom: 8, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: C.forest, borderRadius: 11, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  noticeText: { flex: 1, color: C.white, fontSize: 12, lineHeight: 17, paddingRight: 10 },
  noticeClose: { color: '#FFFFFFA8', fontSize: 22, lineHeight: 22 },
  scroll: { flex: 1 },
  pageContent: { paddingHorizontal: 17, paddingTop: 5, paddingBottom: 30 },
  greetingBlock: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 1, marginBottom: 15},
  greeting: { color: C.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.6 },
  dateLine: { color: C.muted, fontSize: 13, marginTop: 5 },
  pill: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20, alignSelf: 'center' },
  pillText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.7 },
  clockCard: { padding: 20, borderRadius: 22, backgroundColor: C.forest, overflow: 'hidden', marginBottom: 14, shadowColor: C.shadow, shadowOpacity: 1, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 5 },
  clockDecor: { position: 'absolute', width: '43%', height: 120, top: 31, right: -3 },
  statHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  logAction: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8, alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 9, borderRadius: 10, backgroundColor: '#F4DFC4' },
  taskChipLight: { backgroundColor: C.cream, borderColor: C.line },
  taskChipDark: { backgroundColor: C.forest, borderColor: C.forest },
  clockCardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  cardEyebrowLight: { color: '#BDD0BE', fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  clockLabel: { color: C.white, fontSize: 16, fontWeight: '600', marginTop: 6 },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 14, backgroundColor: '#FFFFFF15' },
  livePillOn: { backgroundColor: '#A3C594' },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#C7D7C4' },
  liveDotOn: { backgroundColor: C.forest },
  liveText: { color: '#D8E4D6', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  liveTextOn: { color: C.forest },
  timerText: { color: C.white, fontSize: 40, fontWeight: '600', letterSpacing: 0.5, fontVariant: ['tabular-nums'], marginTop: 11},
  clockSub: { color: '#C0D0C2', fontSize: 12, marginTop: 3, marginBottom: 12},
  taskChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  taskChip: { minHeight: 34, paddingHorizontal: 9, borderRadius: 18, backgroundColor: '#FFFFFF11', borderWidth: 1, borderColor: '#FFFFFF24', flexDirection: 'row', alignItems: 'center', gap: 6 },
  taskChipSelected: { backgroundColor: C.white, borderColor: C.white },
  taskDot: { width: 7, height: 7, borderRadius: 4},
  taskChipText: { color: '#E0EADF', fontSize: 11.5, fontWeight: '600' },
  taskChipTextSelected: { color: C.forest, fontWeight: '800' },
  primaryButton: { minHeight: 49, paddingHorizontal: 18, borderRadius: 14, backgroundColor: C.forest, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  primaryButtonText: { color: C.white, fontSize: 14, fontWeight: '700', letterSpacing: 0.1 },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  clockButton: { backgroundColor: C.white, marginTop: 14},
  clockOutButton: { backgroundColor: '#E4B18D' },
  clockButtonText: { color: C.forest, fontSize: 16 },
  clockFoot: { color: '#ADC4B3', fontSize: 12, textAlign: 'center', marginTop: 11 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  statCard: { flex: 1, minHeight: 120, borderRadius: 19, padding: 14, backgroundColor: C.paper, borderWidth: 1, borderColor: '#EDEAE2' },
  statCardWarm: { backgroundColor: '#FCF0E0'},
  statValue: { color: C.ink, fontSize: 21, fontWeight: '700', letterSpacing: -0.5, marginTop: 9 },
  statCaption: { color: C.muted, fontSize: 12, fontWeight: '600', flexShrink: 1 },
  progressTrack: { height: 5, backgroundColor: '#E9EDE6', borderRadius: 3, marginTop: 12, overflow: 'hidden' },
  progressTrackLarge: { height: 7, backgroundColor: '#E9EDE6', borderRadius: 5, marginTop: 15, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5, backgroundColor: C.forestLight },
  progressHint: { color: C.faint, fontSize: 11, marginTop: 6 },
  smallStatLine: { color: '#7D4C23', fontSize: 12, fontWeight: '700' },
  card: { backgroundColor: C.paper, borderRadius: 19, borderWidth: 1, borderColor: '#EDEAE2', paddingHorizontal: 16, paddingVertical: 17, marginBottom: 14, shadowColor: C.shadow, shadowOpacity: 1, shadowRadius: 13, shadowOffset: { width: 0, height: 5 }, elevation: 2 },
  locationCard: { paddingVertical: 17, borderRadius: 22 },
  locationTitle: { color: C.ink, fontSize: 20, fontWeight: '800' },
  locationCopy: { color: C.muted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  locationMap: { height: 120, borderRadius: 15, marginTop: 12, backgroundColor: '#DCEBED', alignItems: 'center', justifyContent: 'center' },
  locationPin: { fontSize: 30 },
  locationShop: { color: C.forest, fontWeight: '800', marginTop: 3 },
  locationMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 13 },
  locationLabel: { color: C.ink, fontSize: 15, fontWeight: '700' },
  locationValue: { color: C.forest, fontSize: 17, fontWeight: '800' },
  locationStatus: { color: C.muted, fontSize: 12, marginTop: 8 },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { color: C.ink, fontSize: 15, fontWeight: '700' },
  cardSubtitle: { color: C.muted, fontSize: 12, marginTop: 4 },
  textAction: { color: C.forestLight, fontSize: 13, fontWeight: '700' },
  chartRow: { height: 95, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', paddingTop: 10 },
  chartDay: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  chartValue: { color: C.muted, fontSize: 10, height: 13, marginBottom: 4 },
  chartValueToday: { color: C.camel, fontWeight: '800' },
  barTrack: { width: 19, height: 46, borderRadius: 8, backgroundColor: '#F0F1EC', justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 8, minHeight: 0 },
  chartDayLabel: { color: C.faint, fontSize: 11, marginTop: 7, fontWeight: '600' },
  chartDayToday: { color: C.forest, fontWeight: '800' },
  chartDayFuture: { opacity: 0.55 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 10 },
  sectionTitle: { color: C.ink, fontSize: 15, fontWeight: '700' },
  recentCard: { paddingVertical: 2, paddingHorizontal: 14 },
  timeEntryRow: { minHeight: 59, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: C.line, gap: 11 },
  timeEntryRowCompact: { minHeight: 58 },
  timeEntryRowLast: { borderBottomWidth: 0 },
  entryColor: { width: 4, height: 31, borderRadius: 3 },
  entryDetails: { flex: 1 },
  entryTask: { color: C.ink, fontSize: 14, fontWeight: '700' },
  entryMeta: { color: C.muted, fontSize: 12, marginTop: 4 },
  entryHours: { color: C.ink, fontSize: 13, fontWeight: '700' },
  viewAllButton: { minHeight: 43, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderTopColor: C.line },
  bottomNav: { minHeight: 67, borderTopWidth: 1, borderTopColor: '#E8E5DC', backgroundColor: C.paper, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingHorizontal: 23, paddingTop: 1},
  navItem: { minWidth: 72, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navIconWrap: { width: 50, height: 30, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  navIconWrapActive: { backgroundColor: C.mint },
  navLabel: { color: C.muted, fontSize: 11, fontWeight: '600' },
  navLabelActive: { color: C.forest, fontWeight: '800' },
  pageHeading: { marginTop: 16, marginBottom: 18 },
  pageEyebrow: { color: C.camel, fontSize: 9, fontWeight: '800', letterSpacing: 1.7 },
  pageTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  pageTitle: { color: C.ink, fontSize: 31, letterSpacing: -1, fontWeight: '700' },
  pageSubtitle: { color: C.muted, fontSize: 13, marginTop: 3 },
  teamPeriod: { color: '#875C36', fontSize: 12, fontWeight: '700', marginTop: 9 },
  addCircle: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.forest, alignItems: 'center', justifyContent: 'center' },
  weekCard: { paddingHorizontal: 17, paddingVertical: 15, marginBottom: 19 },
  weekSwitcher: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 12 },
  weekArrow: { width: 39, height: 39, borderRadius: 11, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' },
  weekArrowDisabled: { opacity: 0.35 },
  weekArrowText: { color: C.forest, fontSize: 25, lineHeight: 27, fontWeight: '400' },
  weekNameWrap: { alignItems: 'center' },
  weekName: { color: C.ink, fontSize: 15, fontWeight: '700' },
  weekThisLabel: { color: C.camel, fontSize: 8, fontWeight: '800', letterSpacing: 1.4, marginTop: 3 },
  weekTotalBlock: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 15 },
  weekTotalCaption: { color: C.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1.2 },
  weekTotal: { color: C.ink, fontSize: 26, fontWeight: '700', letterSpacing: -0.6, marginTop: 4 },
  weekTarget: { alignItems: 'flex-end', marginBottom: 5 },
  weekTargetValue: { color: C.forest, fontSize: 17, fontWeight: '800' },
  weekTargetLabel: { color: C.muted, fontSize: 9, marginTop: 2 },
  dayGroup: { marginBottom: 14 },
  dayHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7, paddingHorizontal: 2 },
  dayDate: { color: C.ink, fontSize: 14, fontWeight: '700' },
  dayHours: { color: C.muted, fontSize: 12, fontWeight: '700' },
  dayEntriesCard: { paddingHorizontal: 13, paddingVertical: 0, marginBottom: 0 },
  entryWithDelete: { flexDirection: 'row', alignItems: 'center' },
  entryGrow: { flex: 1 },
  deleteEntry: { width: 30, height: 38, alignItems: 'center', justifyContent: 'center', marginLeft: 5 },
  emptyDay: { paddingVertical: 13, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#F1F0E9' },
  emptyDayText: { color: C.faint, fontSize: 12},
  weekEmpty: { marginTop: 8 },
  retentionFooter: { color: C.muted, textAlign: 'center', fontSize: 11, marginTop: 7, marginBottom: 20 },
  teamSummary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: C.forest, borderRadius: 18, paddingVertical: 20, paddingHorizontal: 8, marginBottom: 22 },
  teamSummaryCell: { flex: 1, alignItems: 'center' },
  teamSummaryValue: { color: C.white, fontSize: 22, fontWeight: '700' },
  teamSummaryLabel: { color: '#B7CCBC', fontSize: 9, textAlign: 'center', fontWeight: '800', marginTop: 5 },
  teamSummaryDivider: { width: 1, height: 33, backgroundColor: '#FFFFFF2B' },
  activeSlash: { color: '#C0D0C2', fontSize: 12, fontWeight: '500' },
  peopleCard: { paddingHorizontal: 14, paddingVertical: 0 },
  personRow: { minHeight: 74, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  personLast: { borderBottomWidth: 0 },
  personAvatar: { width: 39, height: 39, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  personAvatarText: { color: C.ink, fontWeight: '800', fontSize: 11 },
  personInfo: { flex: 1 },
  personName: { color: C.ink, fontSize: 13, fontWeight: '700' },
  personRole: { color: C.muted, fontSize: 12, marginTop: 4 },
  personMeta: { alignItems: 'flex-end', minWidth: 81 },
  personHours: { color: C.ink, fontSize: 13, fontWeight: '700' },
  presenceRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
  presenceRowActive: { backgroundColor: C.mint, borderRadius: 9, paddingHorizontal: 6, paddingVertical: 3 },
  presenceDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#B9C0B7' },
  presenceDotActive: { backgroundColor: C.forestLight },
  presenceText: { color: C.muted, fontSize: 11},
  presenceTextActive: { color: C.forest, fontWeight: '700' },
  emptyState: { paddingVertical: 24, alignItems: 'center', paddingHorizontal: 14 },
  emptyIcon: { width: 36, height: 36, borderRadius: 13, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  emptyIconText: { color: C.forest, fontSize: 19 },
  emptyTitle: { color: C.ink, fontSize: 12, fontWeight: '700' },
  emptyCopy: { color: C.muted, fontSize: 10, textAlign: 'center', lineHeight: 15, marginTop: 5 },
  loginRoot: { flex: 1, backgroundColor: C.cream, paddingHorizontal: 23, justifyContent: 'space-between' },
  loginHeader: { paddingTop: 17 },
  loginCard: { backgroundColor: C.paper, padding: 22, borderRadius: 23, borderWidth: 1, borderColor: C.line, shadowColor: C.shadow, shadowOpacity: 1, shadowRadius: 20, shadowOffset: { width: 0, height: 9 }, elevation: 4 },
  loginEyebrow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 13 },
  eyebrowDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.camel },
  eyebrowText: { color: C.camel, fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  loginTitle: { color: C.ink, fontSize: 29, fontWeight: '700', letterSpacing: -0.8 },
  loginCopy: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 24 },
  fieldLabel: { color: C.muted, fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 7, marginTop: 10 },
  input: { width: '100%', height: 47, borderWidth: 1, borderColor: C.line, backgroundColor: '#FFFEFB', borderRadius: 12, color: C.ink, paddingHorizontal: 10, fontSize: 16},
  formError: { color: C.danger, fontSize: 13, lineHeight: 16, marginTop: 9 },
  loginButton: { marginTop: 21 },
  forgotButton: { alignItems: 'center', paddingTop: 16, paddingBottom: 4 },
  loginFoot: { color: '#9B9C90', fontSize: 10, textAlign: 'center', paddingBottom: 22 },
  optionalLabel: { color: C.faint, fontSize: 8, letterSpacing: 0.8 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalScrim: { ...StyleSheet.absoluteFill, backgroundColor: '#18241CB5' },
  modalSheet: { backgroundColor: C.paper, paddingHorizontal: 21, paddingTop: 11, paddingBottom: Platform.OS === 'ios' ? 28 : 19, borderTopLeftRadius: 25, borderTopRightRadius: 25, maxHeight: '92%' },
  sheetHandle: { width: 38, height: 4, borderRadius: 3, backgroundColor: '#D9D8D0', alignSelf: 'center', marginBottom: 16 },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  modalEyebrow: { color: C.camel, fontSize: 8, fontWeight: '800', letterSpacing: 1.5 },
  modalTitle: { color: C.ink, fontSize: 24, fontWeight: '700', letterSpacing: -0.5, marginTop: 4 },
  closeButton: { width: 34, height: 34, backgroundColor: '#F0EFE8', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: C.muted, fontSize: 22, lineHeight: 24 },
  formRow: { flexDirection: 'row', gap: 11 },
  formHalf: { flex: 1 },
  noteInput: { height: 44 },
  retentionHint: { color: C.faint, fontSize: 12, marginTop: 8 },
  saveButton: { marginTop: 15, backgroundColor: C.forest },
});
