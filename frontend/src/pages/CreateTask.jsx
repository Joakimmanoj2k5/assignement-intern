import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tasksAPI } from '../services/api';

const OPERATIONS = [
  { value: 'uppercase', label: 'Uppercase', desc: 'Convert all text to UPPERCASE', icon: '🔠' },
  { value: 'lowercase', label: 'Lowercase', desc: 'Convert all text to lowercase', icon: '🔡' },
  { value: 'reverse', label: 'Reverse', desc: 'Reverse the entire string', icon: '🔄' },
  { value: 'wordcount', label: 'Word Count', desc: 'Count words, characters, and more', icon: '🔢' },
];

const CreateTask = () => {
  const [title, setTitle] = useState('');
  const [inputText, setInputText] = useState('');
  const [operation, setOperation] = useState('uppercase');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await tasksAPI.create({ title, inputText, operation });
      navigate(`/tasks/${res.data.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Failed to create task.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      <div className="page-header">
        <h1 className="page-title">Create New Task</h1>
        <p className="page-subtitle">Define a text processing operation to run asynchronously</p>
      </div>

      <div className="glass-card-static" style={{ maxWidth: 700 }}>
        {error && <div className="alert-error" id="create-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="task-title">Task Title</label>
            <input id="task-title" type="text" className="form-input"
              placeholder="e.g., Convert README to uppercase"
              value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-operation">Operation</label>
            <select id="task-operation" className="form-select" value={operation}
              onChange={(e) => setOperation(e.target.value)}>
              {OPERATIONS.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.icon} {op.label} — {op.desc}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="task-input">Input Text</label>
            <textarea id="task-input" className="form-textarea"
              placeholder="Enter the text you want to process..."
              value={inputText} onChange={(e) => setInputText(e.target.value)}
              required maxLength={10000} rows={6} />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'right' }}>
              {inputText.length}/10000
            </span>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading} id="task-submit">
              {loading ? <><span className="spinner spinner-sm"></span> Creating...</> : '⚡ Run Task'}
            </button>
            <button type="button" className="btn btn-secondary btn-lg" onClick={() => navigate('/')} id="task-cancel">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTask;
