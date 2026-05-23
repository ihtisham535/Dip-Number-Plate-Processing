import { useEffect, useMemo, useState } from 'react';

const defaultForm = {
  action: 'extract',
  image: null
};

function App() {
  const [form, setForm] = useState(defaultForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [dragActive, setDragActive] = useState(false);

  const selectedName = useMemo(() => form.image?.name ?? 'No file selected', [form.image]);
  const stats = useMemo(
    () => [
      { label: 'Recent scans', value: history.length.toString() },
      { label: 'Processing mode', value: form.action === 'extract' ? 'Extract text' : 'Blur plate' },
      { label: 'Workflow', value: 'Fast and private' }
    ],
    [form.action, history.length]
  );

  const formatTime = value => {
    if (!value) {
      return 'Just now';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return 'Just now';
    }

    return new Intl.DateTimeFormat('en', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const loadHistory = async () => {
    const response = await fetch('/api/scans');
    const data = await response.json();
    setHistory(data);
  };

  useEffect(() => {
    loadHistory().catch(() => setHistory([]));
  }, []);

  const onFileChange = event => {
    const file = event.target.files?.[0] || null;
    setForm(current => ({ ...current, image: file }));
  };

  const pickFile = () => {
    document.getElementById('image-upload')?.click();
  };

  const clearSelection = () => {
    setForm(current => ({ ...current, image: null }));
    const input = document.getElementById('image-upload');
    if (input) {
      input.value = '';
    }
  };

  const handleDrop = event => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0] || null;

    if (file) {
      setForm(current => ({ ...current, image: file }));
    }
  };

  const submit = async event => {
    event.preventDefault();
    if (!form.image) {
      setError('Choose an image first.');
      return;
    }

    setBusy(true);
    setError('');
    setResult(null);

    try {
      const payload = new FormData();
      payload.append('image', form.image);
      payload.append('action', form.action);

      const response = await fetch('/api/process', {
        method: 'POST',
        body: payload
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Processing failed.');
      }

      setResult(data);
      await loadHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">PF</div>
          <div>
            <p className="eyebrow">PlateFlow Studio</p>
            <h1>Professional plate processing workspace</h1>
          </div>
        </div>
      </header>

      <section className="hero-grid">
        <section className="hero-copy panel-surface">
          <div className="hero-badge-row">
            <span className="hero-badge">Fast OCR</span>
            <span className="hero-badge">Privacy blur</span>
            <span className="hero-badge">Clean history</span>
          </div>

          <h2>Extract or blur plate images with a cleaner, focused workflow.</h2>
          <p className="lede">
            Drag an image into the workspace, choose your action, and let the backend handle OCR, masking, and data storage.
          </p>

          <div className="metrics">
            {stats.map(item => (
              <div key={item.label} className="metric-card">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>

          <div className="feature-list">
            <div>
              <strong>1.</strong>
              <p>Upload from your device or drag and drop directly into the panel.</p>
            </div>
            <div>
              <strong>2.</strong>
              <p>Pick extraction or blur mode without leaving the page.</p>
            </div>
            <div>
              <strong>3.</strong>
              <p>Review the result and keep every scan organized in the history feed.</p>
            </div>
          </div>
        </section>

        <form className="panel-surface workbench" onSubmit={submit}>
          <div className="panel-header">
            <div>
              <p className="section-kicker">Process image</p>
              <h3>Upload workspace</h3>
            </div>
            <p>Choose a file, then run the workflow.</p>
          </div>

          <div
            className={dragActive ? 'dropzone active' : 'dropzone'}
            onClick={pickFile}
            onDragEnter={event => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragOver={event => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={event => {
              event.preventDefault();
              setDragActive(false);
            }}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            onKeyDown={event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                pickFile();
              }
            }}
          >
            <input id="image-upload" type="file" accept="image/*" onChange={onFileChange} />
            <div className="dropzone-icon">⬆</div>
            <h4>Drag & drop an image here</h4>
            <p>or click to browse files from your computer</p>
          </div>

          <div className="selection-row">
            <div>
              <span className="label">Selected file</span>
              <strong>{selectedName}</strong>
            </div>
            {form.image ? (
              <button className="ghost-button" type="button" onClick={clearSelection}>
                Remove
              </button>
            ) : null}
          </div>

          <div className="mode-switch" role="tablist" aria-label="Processing mode">
            <button
              type="button"
              className={form.action === 'extract' ? 'mode-chip active' : 'mode-chip'}
              onClick={() => setForm(current => ({ ...current, action: 'extract' }))}
            >
              <span>Extract plate text</span>
            </button>
            <button
              type="button"
              className={form.action === 'blur' ? 'mode-chip active' : 'mode-chip'}
              onClick={() => setForm(current => ({ ...current, action: 'blur' }))}
            >
              <span>Blur plate</span>
            </button>
          </div>

          {error ? <div className="error-box">{error}</div> : null}

          <div className="action-row">
            <button className="primary-button" type="submit" disabled={busy || !form.image}>
              {busy ? 'Processing...' : 'Run analysis'}
            </button>
          </div>
        </form>
      </section>

      {result ? (
        <section className="results-grid">
          <article className="result-card panel-surface">
            <div className="panel-header compact">
              <div>
                <p className="section-kicker">Result</p>
                <h3>Analysis summary</h3>
              </div>
              <span className={result.detected ? 'result-pill success' : 'result-pill warning'}>
                {result.detected ? 'Detected' : 'Not detected'}
              </span>
            </div>

            <dl className="summary-grid">
              <div>
                <dt>Action</dt>
                <dd>{result.action}</dd>
              </div>
              <div>
                <dt>Plate text</dt>
                <dd>{result.plateText || 'No text returned'}</dd>
              </div>
              <div>
                <dt>Notes</dt>
                <dd>{result.notes || 'Complete'}</dd>
              </div>
              <div>
                <dt>Saved to</dt>
                <dd>MongoDB</dd>
              </div>
            </dl>
          </article>

          <article className="preview-card panel-surface">
            <div className="panel-header compact">
              <div>
                <p className="section-kicker">Preview</p>
                <h3>Image comparison</h3>
              </div>
            </div>

            <div className="preview-frame">
              <div className="preview-head">
                <div>
                  <span className="preview-label">Source image</span>
                  <strong>{selectedName}</strong>
                </div>
                <span className={result.detected ? 'result-pill success' : 'result-pill warning'}>
                  {result.detected ? 'Plate found' : 'No plate found'}
                </span>
              </div>

              <div className="image-grid">
                <figure>
                  <img src={result.uploadedUrl} alt="Uploaded" />
                  <figcaption>Original image</figcaption>
                </figure>
                {result.processedUrl ? (
                  <figure>
                    <img src={result.processedUrl} alt="Processed" />
                    <figcaption>Processed output</figcaption>
                  </figure>
                ) : (
                  <div className="preview-empty">
                    <span>No processed image yet.</span>
                  </div>
                )}
              </div>
            </div>
          </article>
        </section>
      ) : null}

      <section className="history-section panel-surface">
        <div className="panel-header compact">
          <div>
            <p className="section-kicker">Activity</p>
            <h3>Recent scans</h3>
          </div>
          <p>Latest jobs update here after each run.</p>
        </div>

        <div className="history-list">
          {history.length === 0 ? <div className="empty-state">No scans yet.</div> : null}
          {history.map(item => (
            <article key={item._id || item.id || `${item.originalName}-${item.createdAt}`} className="history-item">
              <div className="history-main">
                <span className={item.detected ? 'history-status success' : 'history-status warning'}>
                  {item.detected ? 'Detected' : 'Not detected'}
                </span>
                <strong>{item.originalName}</strong>
                <p>{item.action === 'extract' ? 'Extraction' : 'Blur'} · {formatTime(item.createdAt)}</p>
              </div>
              <div className="history-meta">
                <span>{item.plateText || 'No plate text'}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default App;