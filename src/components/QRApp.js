import React, { useState, useRef, useEffect } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Html5Qrcode } from 'html5-qrcode';
import './QRApp.css';

function QRApp() {
  const [activeTab, setActiveTab] = useState('generate');
  const [inputText, setInputText] = useState('');
  const [qrValue, setQrValue] = useState('');
  const [qrColor, setQrColor] = useState('#000000');
  const [qrBg, setQrBg] = useState('#ffffff');
  const [qrSize, setQrSize] = useState(256);
  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem('qrHistory') || '[]'));
  const [scanResult, setScanResult] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const qrRef = useRef(null);
  const scannerRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('qrHistory', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const generateQR = () => {
    if (!inputText.trim()) {
      setError('Lütfen bir metin veya URL girin.');
      return;
    }
    setError('');
    setQrValue(inputText);
    const newHistory = [
      { id: Date.now(), text: inputText, date: new Date().toLocaleString('tr-TR') },
      ...history.slice(0, 9)
    ];
    setHistory(newHistory);
  };

  const downloadQR = () => {
    const canvas = document.querySelector('#qr-canvas canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qrcode.png';
    a.click();
  };

  const startScanner = async () => {
    setScanning(true);
    setScanResult('');
    setError('');

    try {
      const scanner = new Html5Qrcode('qr-reader');
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (text) => {
          setScanResult(text);
          scanner.stop().then(() => setScanning(false));
        },
        () => {}
      );
    } catch (err) {
      setError('Kamera erişimi reddedildi veya desteklenmiyor.');
      setScanning(false);
    }
  };

  const stopScanner = () => {
    if (scannerRef.current) {
      scannerRef.current.stop().then(() => {
        setScanning(false);
      }).catch(() => setScanning(false));
    }
  };

  const loadFromHistory = (text) => {
    setInputText(text);
    setQrValue(text);
    setActiveTab('generate');
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.removeItem('qrHistory');
  };

  return (
    <div className="qr-app">
      {/* Header */}
      <div className="header">
        <div className="header-icon">⬛</div>
        <h1>QR Kod Uygulaması</h1>
        <p>QR kod üret, kamerayla oku, indir</p>
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={activeTab === 'generate' ? 'tab active' : 'tab'} onClick={() => setActiveTab('generate')}>✨ Üret</button>
        <button className={activeTab === 'scan' ? 'tab active' : 'tab'} onClick={() => { setActiveTab('scan'); stopScanner(); }}>📷 Tara</button>
        <button className={activeTab === 'history' ? 'tab active' : 'tab'} onClick={() => setActiveTab('history')}>🕐 Geçmiş {history.length > 0 && <span className="badge">{history.length}</span>}</button>
      </div>

      {/* Generate Tab */}
      {activeTab === 'generate' && (
        <div className="generate-section">
          <div className="input-group">
            <label>Metin veya URL girin</label>
            <textarea
              placeholder="https://github.com/kullaniciadi veya herhangi bir metin..."
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              rows={3}
            />
          </div>

          {error && <div className="error-box">{error}</div>}

          <div className="customize-grid">
            <div className="color-group">
              <label>QR Rengi</label>
              <div className="color-input">
                <input type="color" value={qrColor} onChange={e => setQrColor(e.target.value)} />
                <span>{qrColor}</span>
              </div>
            </div>
            <div className="color-group">
              <label>Arka Plan</label>
              <div className="color-input">
                <input type="color" value={qrBg} onChange={e => setQrBg(e.target.value)} />
                <span>{qrBg}</span>
              </div>
            </div>
            <div className="size-group">
              <label>Boyut: {qrSize}px</label>
              <input type="range" min="128" max="512" step="32" value={qrSize} onChange={e => setQrSize(Number(e.target.value))} />
            </div>
          </div>

          <button className="btn-primary" onClick={generateQR}>✨ QR Kod Üret</button>

          {qrValue && (
            <div className="qr-result">
              <div id="qr-canvas" ref={qrRef}>
                <QRCodeCanvas
                  value={qrValue}
                  size={qrSize}
                  fgColor={qrColor}
                  bgColor={qrBg}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <p className="qr-text">{qrValue}</p>
              <button className="btn-download" onClick={downloadQR}>⬇️ PNG İndir</button>
            </div>
          )}
        </div>
      )}

      {/* Scan Tab */}
      {activeTab === 'scan' && (
        <div className="scan-section">
          {!scanning && !scanResult && (
            <button className="btn-primary" onClick={startScanner}>📷 Kamerayı Başlat</button>
          )}

          <div id="qr-reader" style={{ width: '100%' }}></div>

          {scanning && (
            <button className="btn-secondary" onClick={stopScanner}>⏹ Durdur</button>
          )}

          {error && <div className="error-box">{error}</div>}

          {scanResult && (
            <div className="scan-result">
              <h3>✅ QR Kod Okundu!</h3>
              <div className="result-text">{scanResult}</div>
              {scanResult.startsWith('http') && (
                <a href={scanResult} target="_blank" rel="noopener noreferrer" className="btn-link">
                  🔗 Bağlantıyı Aç
                </a>
              )}
              <button className="btn-secondary" onClick={() => { setScanResult(''); startScanner(); }}>
                📷 Tekrar Tara
              </button>
            </div>
          )}
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="history-section">
          {history.length === 0 ? (
            <div className="empty-state">Henüz QR kod üretilmedi 📭</div>
          ) : (
            <>
              {history.map(item => (
                <div key={item.id} className="history-item" onClick={() => loadFromHistory(item.text)}>
                  <div className="history-qr">
                    <QRCodeCanvas value={item.text} size={60} level="L" />
                  </div>
                  <div className="history-info">
                    <p className="history-text">{item.text}</p>
                    <span className="history-date">{item.date}</span>
                  </div>
                  <span className="history-arrow">→</span>
                </div>
              ))}
              <button className="clear-btn" onClick={clearHistory}>🗑️ Geçmişi Temizle</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default QRApp;