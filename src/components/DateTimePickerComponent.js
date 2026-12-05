import React, {useEffect, useState} from 'react';
import {Text, View} from 'react-native';
import DatePicker from 'react-native-date-picker';
import Animated, {FadeIn} from 'react-native-reanimated';
import normalize from '../utils/normalize';
import {Colors, Fonts} from '../themes/Themes';
import AnimatedPressable from './AnimatedPressable';
import {toDate} from '../utils/taskHelpers';

const DateTimePickerComponent = ({dateTime, setDateTime}) => {
  const [open, setOpen] = useState(false);
  const [pickerDate, setPickerDate] = useState(toDate(dateTime) || new Date());
  const selectedDate = toDate(dateTime);

  useEffect(() => {
    setPickerDate(toDate(dateTime) || new Date());
  }, [dateTime]);

  return (
    <>
      <Animated.View entering={FadeIn.duration(280)}>
        <AnimatedPressable
          onPress={() => setOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={selectedDate ? 'Change task date and time' : 'Choose task date and time'}
          style={styles.dateCard}
        >
          <View style={styles.calendarTile}>
            <Text style={styles.calendarGlyph}>◷</Text>
          </View>
          <View style={styles.dateTextBlock}>
            <Text style={styles.dateCaption}>{selectedDate ? 'SCHEDULED FOR' : 'SET A REMINDER'}</Text>
            <Text style={styles.dateValue}>
              {selectedDate
                ? selectedDate.toLocaleDateString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })
                : 'Choose date and time'}
            </Text>
            {selectedDate && (
              <Text style={styles.timeValue}>
                {selectedDate.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}
              </Text>
            )}
          </View>
          <View style={styles.changePill}>
            <Text style={styles.changeText}>{selectedDate ? 'Change' : 'Select'}</Text>
            <Text style={styles.chevron}>›</Text>
          </View>
        </AnimatedPressable>
      </Animated.View>
      <DatePicker
        modal
        open={open}
        date={pickerDate}
        mode="datetime"
        onConfirm={selected => {
          setOpen(false);
          setPickerDate(selected);
          setDateTime(selected);
        }}
        onCancel={() => setOpen(false)}
        textColor={Colors.ink}
        theme="light"
        locale="en"
      />
    </>
  );
};

const styles = {
  dateCard: {
    minHeight: normalize(67),
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: normalize(11),
    paddingVertical: normalize(9),
    marginTop: normalize(4),
    backgroundColor: Colors.surface,
    borderRadius: normalize(15),
    borderWidth: 1,
    borderColor: Colors.border,
  },
  calendarTile: {
    width: normalize(39),
    height: normalize(39),
    borderRadius: normalize(12),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.mintSoft,
  },
  calendarGlyph: {fontSize: normalize(22), color: Colors.forest, marginTop: normalize(-3)},
  dateTextBlock: {flex: 1, marginLeft: normalize(10)},
  dateCaption: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(6.5), letterSpacing: 1, color: Colors.muted},
  dateValue: {fontFamily: Fonts.Poppins_Medium, fontSize: normalize(9), color: Colors.ink, marginTop: normalize(2)},
  timeValue: {fontFamily: Fonts.Poppins_Regular, fontSize: normalize(8), color: Colors.forestLight, marginTop: normalize(1)},
  changePill: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: normalize(9), paddingVertical: normalize(6), backgroundColor: Colors.canvas, borderRadius: normalize(9)},
  changeText: {fontFamily: Fonts.Poppins_Medium, color: Colors.forestLight, fontSize: normalize(7)},
  chevron: {fontFamily: Fonts.Poppins_Regular, color: Colors.forestLight, fontSize: normalize(14), marginLeft: normalize(4), marginTop: normalize(-1)},
};

export default DateTimePickerComponent;
