import Animated, {FadeInDown, useReducedMotion} from 'react-native-reanimated';
import {BreathingView, ProgressRing} from './TaskMotion';
import ThemedModal from 'react-native-modal';
import React, {useEffect, useRef, useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import AnimatedPressable from './AnimatedPressable';
import {Colors, Fonts} from '../themes/Themes';
import {isSameLocalDay, toDate} from '../utils/taskHelpers';

export default function DailyTools({tasks, onTemplate, onReschedule}) {
  const [toolPopup, setToolPopup] = useState(null);
  const afterClose = useRef(null);
  const closeTool = () => setToolPopup(null);
  const openTaskAfterClose = action => {afterClose.current = action; closeTool();};
  const [focusVisible, setFocusVisible] = useState(false);
  const closeFocus = () => {setFocusVisible(false); setFocus(null); setDeadline(null);};
  const [focus, setFocus] = useState(null);
  const [deadline, setDeadline] = useState(null);
  const [remaining, setRemaining] = useState(1500);
  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) setDeadline(null);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadline]);
  const pending = tasks.filter(task => task.status !== 'completed');
  const today = new Date();
  const completed = tasks.filter(task => task.status === 'completed' && toDate(task.completedAt) && isSameLocalDay(toDate(task.completedAt), today));
  const overdue = pending.filter(task => toDate(task.dateTime) && toDate(task.dateTime) < today);
  const button = (label, action) => <AnimatedPressable style={styles.button} onPress={action}><Text style={styles.label}>{label}</Text></AnimatedPressable>;
  const templateOptions = [
    {title: 'Weekly review', symbol: '↻', description: 'Reflect on your week and plan the next.', steps: ['Review completed tasks', 'Plan next week']},
    {title: 'Shopping list', symbol: '☷', description: 'Keep the essentials together.', steps: ['Check supplies', 'Write shopping list']},
    {title: 'Morning routine', symbol: '☀', description: 'Give your day a gentle beginning.', steps: ['Drink water', 'Plan the day']},
  ];
  return <View style={styles.card}>
    <Text style={styles.title}>Make a little progress</Text>
    <View style={styles.row}>
      {button('Focus', () => setFocusVisible(true))}
      {button('Templates', () => setToolPopup('templates'))}
      {button('Daily review', () => setToolPopup('review'))}
    </View>
    <ThemedModal isVisible={!!toolPopup} onBackdropPress={closeTool} onBackButtonPress={closeTool}
      onModalHide={() => {const action = afterClose.current; afterClose.current = null; action?.();}}
      animationIn="fadeIn" animationOut="fadeOut" animationInTiming={220} animationOutTiming={180}
      backdropOpacity={0.55} statusBarTranslucent useNativeDriver useNativeDriverForBackdrop hideModalContentWhileAnimating style={styles.toolModal}>
      <View style={styles.sheet}>
        <View style={styles.modalHeader}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>{toolPopup === 'templates' ? 'A LITTLE HEAD START' : 'EVERY STEP COUNTS'}</Text>
            <Text style={styles.modalTitle}>{toolPopup === 'templates' ? 'Start with a template.' : 'Your day so far.'}</Text>
          </View>
          <AnimatedPressable onPress={closeTool} style={styles.close} accessibilityRole="button" accessibilityLabel="Close popup"><Text style={styles.closeText}>×</Text></AnimatedPressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          {toolPopup === 'templates' ? <>
            <Text style={styles.subtitle}>Choose a starting point, then make it yours with a date and time.</Text>
            {templateOptions.map((option, index) => <Animated.View key={option.title} entering={FadeInDown.delay(index * 65).duration(280)}><AnimatedPressable style={styles.taskOption} accessibilityRole="button" onPress={() => openTaskAfterClose(() => onTemplate({taskTitle: option.title, priority: 'Medium', category: 'Personal', subtasks: option.steps.map((title, i) => ({id: `${Date.now()}-${i}`, title, done: false}))}))}>
              <View style={styles.taskSymbol}><Text style={styles.symbolText}>{option.symbol}</Text></View>
              <View style={styles.optionCopy}><Text style={styles.optionTitle}>{option.title}</Text><Text style={styles.optionMeta}>{option.description}</Text><Text style={styles.templateCount}>{option.steps.length} checklist steps · Customisable</Text></View>
              <Text style={styles.arrow}>›</Text>
            </AnimatedPressable></Animated.View>)}
          </> : <>
            <Text style={styles.subtitle}>A moment to see your progress and make room for what’s next.</Text>
            <View style={styles.timerPanel}>
              <Text style={styles.timerCaption}>COMPLETED TODAY</Text>
              <ProgressRing progress={completed.length / Math.max(1, completed.length + pending.length)} size={140}><CountUp value={completed.length} style={styles.reviewCount} /></ProgressRing>
              <Text style={styles.timerHint}>{completed.length ? 'Small wins add up. Keep going at your pace.' : 'A fresh opportunity for one small win.'}</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.stat}><CountUp value={pending.length} style={styles.statCount} /><Text style={styles.optionMeta}>Unfinished overall</Text></View>
              <View style={styles.stat}><CountUp value={overdue.length} style={[styles.statCount, styles.overdueCount]} /><Text style={styles.optionMeta}>Overdue</Text></View>
            </View>
            {overdue.length > 0 && <AnimatedPressable style={styles.primary} accessibilityRole="button" onPress={() => {const task = [...overdue].sort((a, b) => toDate(a.dateTime) - toDate(b.dateTime))[0]; openTaskAfterClose(() => onReschedule(task));}}><Text style={styles.primaryText}>Reschedule oldest task  →</Text></AnimatedPressable>}
            <AnimatedPressable style={styles.secondary} onPress={closeTool} accessibilityRole="button"><Text style={styles.label}>Done for now</Text></AnimatedPressable>
          </>}
        </ScrollView>
      </View>
    </ThemedModal>
    <Modal visible={focusVisible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={closeFocus}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={closeFocus} accessibilityRole="button" accessibilityLabel="Dismiss focus" />
        <View style={styles.sheet}>
          <View style={styles.modalHeader}>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>A MOMENT FOR YOU</Text>
              <Text style={styles.modalTitle}>{focus ? 'Find your flow.' : 'Choose your focus.'}</Text>
            </View>
            <AnimatedPressable onPress={closeFocus} style={styles.close} accessibilityRole="button" accessibilityLabel="Close focus">
              <Text style={styles.closeText}>×</Text>
            </AnimatedPressable>
          </View>
          {focus ? <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.taskBadge}><Text style={styles.taskBadgeText}>{focus.taskTitle}</Text></View>
            <View style={styles.timerPanel}>
              <Text style={styles.timerCaption}>{remaining === 0 ? 'WELL DONE' : deadline ? 'STAY WITH THIS MOMENT' : 'YOUR FOCUS TIME'}</Text>
              <BreathingView active={!!deadline && focusVisible}><ProgressRing progress={1 - remaining / 1500}><Text style={styles.timer}>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</Text></ProgressRing></BreathingView>
              <View style={styles.track}><View style={[styles.progress, {width: `${(1 - remaining / 1500) * 100}%`}]} /></View>
              <Text style={styles.timerHint}>{remaining ? 'One task. One calm step forward.' : 'Session complete. Take a short break.'}</Text>
            </View>
            <AnimatedPressable style={styles.primary} accessibilityRole="button" onPress={() => {
              if (deadline) {setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000))); setDeadline(null);}
              else {const seconds = remaining || 1500; setRemaining(seconds); setDeadline(Date.now() + seconds * 1000);}
            }}><Text style={styles.primaryText}>{deadline ? 'Pause session' : remaining === 1500 ? 'Start focus  →' : remaining ? 'Resume focus  →' : 'Start again  →'}</Text></AnimatedPressable>
            <AnimatedPressable style={styles.secondary} onPress={closeFocus} accessibilityRole="button"><Text style={styles.label}>End session</Text></AnimatedPressable>
          </ScrollView> : <>
            <Text style={styles.subtitle}>Pick one task and give it 25 minutes of space.</Text>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.taskList}>
              {pending.length ? pending.map(task => <AnimatedPressable key={task.id} style={styles.taskOption} accessibilityRole="button" onPress={() => {setFocus(task); setRemaining(1500); setDeadline(null);}}>
                <View style={styles.taskSymbol}><Text style={styles.symbolText}>◷</Text></View>
                <View style={styles.optionCopy}><Text style={styles.optionTitle}>{task.taskTitle}</Text><Text style={styles.optionMeta}>{task.category || 'Personal'} · {task.priority || 'Medium'} priority</Text></View>
                <Text style={styles.arrow}>›</Text>
              </AnimatedPressable>) : <Text style={styles.subtitle}>All clear. Add a task to begin your next focus session.</Text>}
            </ScrollView>
          </>}
        </View>
      </View>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  toolModal: {margin: 0, padding: 24, justifyContent: 'center'},
  templateCount: {fontFamily: Fonts.Poppins_Medium, fontSize: 9, color: Colors.forestLight, marginTop: 7},
  reviewCount: {fontFamily: Fonts.Poppins_Regular, fontSize: 56, color: '#FFF5DC', marginTop: 10},
  statsRow: {flexDirection: 'row', gap: 12, marginTop: 14},
  stat: {flex: 1, backgroundColor: '#FFFFFF', padding: 16, borderRadius: 18},
  statCount: {fontFamily: Fonts.Poppins_SemiBold, fontSize: 26, color: Colors.forest},
  overdueCount: {color: Colors.rose},
  card: {marginTop: 16, padding: 14, borderRadius: 20, backgroundColor: Colors.surface},
  title: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.ink, fontSize: 14},
  row: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8},
  button: {padding: 12, backgroundColor: Colors.mintSoft, borderRadius: 12, marginTop: 5},
  label: {fontFamily: Fonts.Poppins_Medium, color: Colors.forest, fontSize: 12},
  overlay: {flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24},
  sheet: {padding: 22, borderRadius: 28, backgroundColor: Colors.canvas, maxHeight: '85%', width: '100%', maxWidth: 480, alignSelf: 'center', borderWidth: 1, borderColor: '#FFFFFF'},
  modalHeader: {flexDirection: 'row', alignItems: 'center', marginBottom: 12},
  headerCopy: {flex: 1},
  eyebrow: {fontFamily: Fonts.Poppins_Medium, fontSize: 9, letterSpacing: 1.5, color: Colors.forestLight},
  modalTitle: {fontFamily: Fonts.Poppins_SemiBold, fontSize: 22, color: Colors.ink, marginTop: 5},
  close: {width: 44, height: 44, borderRadius: 22, backgroundColor: '#E6EBE3', alignItems: 'center', justifyContent: 'center'},
  closeText: {fontSize: 28, color: Colors.forest, lineHeight: 32},
  subtitle: {fontFamily: Fonts.Poppins_Regular, fontSize: 13, lineHeight: 21, color: Colors.muted, marginBottom: 16},
  taskList: {paddingBottom: 8},
  taskOption: {flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 18, backgroundColor: '#FFFFFF', marginBottom: 10},
  taskSymbol: {width: 36, height: 36, borderRadius: 12, backgroundColor: Colors.mintSoft, alignItems: 'center', justifyContent: 'center', marginRight: 12},
  symbolText: {fontSize: 22, color: Colors.forest},
  optionCopy: {flex: 1},
  optionTitle: {fontFamily: Fonts.Poppins_Medium, color: Colors.ink, fontSize: 14},
  optionMeta: {fontFamily: Fonts.Poppins_Regular, color: Colors.muted, fontSize: 10, marginTop: 3},
  arrow: {fontSize: 25, color: Colors.forest, marginLeft: 8},
  taskBadge: {padding: 12, borderRadius: 14, backgroundColor: Colors.mintSoft, marginBottom: 16},
  taskBadgeText: {fontFamily: Fonts.Poppins_Medium, color: Colors.forest, fontSize: 14, textAlign: 'center'},
  timerPanel: {backgroundColor: Colors.forest, padding: 22, borderRadius: 24, alignItems: 'center'},
  timerCaption: {fontFamily: Fonts.Poppins_Medium, fontSize: 9, letterSpacing: 1.3, color: Colors.mint},
  timer: {fontFamily: Fonts.Poppins_Regular, fontSize: 52, color: '#FFF5DC', marginVertical: 15, textAlign: 'center', fontVariant: ['tabular-nums']},
  track: {height: 4, width: '100%', backgroundColor: '#416259', borderRadius: 2, overflow: 'hidden'},
  progress: {height: 4, backgroundColor: Colors.gold},
  timerHint: {fontFamily: Fonts.Poppins_Regular, fontSize: 11, color: Colors.mint, textAlign: 'center', marginTop: 16},
  primary: {backgroundColor: Colors.forest, padding: 16, borderRadius: 16, alignItems: 'center', marginTop: 18},
  primaryText: {fontFamily: Fonts.Poppins_SemiBold, color: Colors.white, fontSize: 14},
  secondary: {padding: 16, alignItems: 'center'},
});

function CountUp({value, style}) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced) {setShown(value); return;}
    const started = Date.now();
    const timer = setInterval(() => {const progress = Math.min(1, (Date.now() - started) / 650); setShown(Math.round(value * progress)); if (progress === 1) clearInterval(timer);}, 35);
    return () => clearInterval(timer);
  }, [value, reduced]);
  return <Text style={style}>{shown}</Text>;
}
