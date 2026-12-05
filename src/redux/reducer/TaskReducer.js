import {createSlice, createAsyncThunk} from '@reduxjs/toolkit';
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';

const getTasksCollection = () => {
  const currentUser = auth().currentUser;
  if (!currentUser) throw new Error('User not authenticated');

  return firestore()
    .collection('users')
    .doc(currentUser.uid)
    .collection('tasks');
};

export const uploadTasktoDb = createAsyncThunk(
  'Task/uploadTasktoDb',
  async (taskData, {rejectWithValue}) => {
    try {
      const taskRef = getTasksCollection().doc();
      await taskRef.set({
        ...taskData,
        createdAt: firestore.FieldValue.serverTimestamp(),
      });
      return {...taskData, id: taskRef.id, createdAt: new Date()};
    } catch (error) {
      return rejectWithValue(error.message || 'Could not save task.');
    }
  },
);

export const getTaskList = createAsyncThunk(
  'Task/getTaskList',
  async (_, {rejectWithValue}) => {
    try {
      const snapshot = await getTasksCollection().get();
      return snapshot.docs.map(doc => ({id: doc.id, ...doc.data()}));
    } catch (error) {
      return rejectWithValue(error.message || 'Could not load tasks.');
    }
  },
);

const initialState = {
  taskList: [],
  loading: false,
  uploading: false,
  success: false,
  error: null,
};

const upsertTaskInState = (state, task) => {
  const index = state.taskList.findIndex(item => item.id === task.id);
  if (index === -1) state.taskList.unshift(task);
  else state.taskList[index] = task;
};

const TaskSlice = createSlice({
  name: 'Task',
  initialState,
  reducers: {
    resetTaskStatus: state => {
      state.success = false;
      state.error = null;
    },
    upsertTask: (state, action) => {
      upsertTaskInState(state, action.payload);
    },
    removeTask: (state, action) => {
      state.taskList = state.taskList.filter(item => item.id !== action.payload);
    },
    setTaskList: (state, action) => {
      state.taskList = action.payload || [];
    },
    clearTaskList: state => {
      state.taskList = [];
      state.error = null;
      state.loading = false;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(uploadTasktoDb.pending, state => {
        state.uploading = true;
        state.success = false;
        state.error = null;
      })
      .addCase(uploadTasktoDb.fulfilled, (state, action) => {
        state.uploading = false;
        state.success = true;
        upsertTaskInState(state, action.payload);
      })
      .addCase(uploadTasktoDb.rejected, (state, action) => {
        state.uploading = false;
        state.success = false;
        state.error = action.payload;
      })
      .addCase(getTaskList.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getTaskList.fulfilled, (state, action) => {
        state.loading = false;
        state.taskList = action.payload;
      })
      .addCase(getTaskList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const {resetTaskStatus, upsertTask, removeTask, setTaskList, clearTaskList} =
  TaskSlice.actions;
export const selectUploadSuccess = state => state.TaskReducer.success;
export const selectTaskList = state => state.TaskReducer.taskList;
export const selectTaskLoading = state => state.TaskReducer.loading;
export const selectTaskError = state => state.TaskReducer.error;

export default TaskSlice.reducer;
