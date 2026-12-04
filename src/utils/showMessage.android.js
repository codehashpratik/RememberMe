import {ToastAndroid} from 'react-native';

const showMessage = message => {
  ToastAndroid.show(message, ToastAndroid.LONG);
};

export default showMessage;
