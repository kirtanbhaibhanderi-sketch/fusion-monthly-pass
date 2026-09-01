'use client';

import { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { downloadExcelCsv, generatePdfReport } from '@/lib/reports';

export default function AdminDashboard() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dashboard Data
  const [stats, setStats] = useState({ totalCards: 0, totalRevenue: 0, totalUses: 0 });
  const [chartData, setChartData] = useState<any[]>([]);
  const [recentPasses, setRecentPasses] = useState<any[]>([]);
  const [recentScans, setRecentScans] = useState<any[]>([]);
  const [cinemas, setCinemas] = useState<any[]>([]);
  const [newCinemaName, setNewCinemaName] = useState('');
  const [userRole, setUserRole] = useState('ADMIN');
  const [userCinemaId, setUserCinemaId] = useState('');
  
  const [staff, setStaff] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [newStaff, setNewStaff] = useState({ username: '', password: '', email: '', cinemaId: '', role: 'CASHIER' });
  const [activeTab, setActiveTab] = useState('OVERVIEW'); // OVERVIEW, TRANSACTIONS, LOCATIONS, LOOKUP, SETTINGS
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  
  // Date Range Filtering for Transactions & Scans
  const [txStartDate, setTxStartDate] = useState('');
  const [txEndDate, setTxEndDate] = useState('');
  const [scanStartDate, setScanStartDate] = useState('');
  const [scanEndDate, setScanEndDate] = useState('');

  // Movies & Greetings
  const [movies, setMovies] = useState<any[]>([]);
  const [newMovie, setNewMovie] = useState({ movieName: '', message: '' });
  
  // Daily Audit Data
  const [auditData, setAuditData] = useState<any>(null);

  // Settings Form (Global & Cinema Specific)
  const [settings, setSettings] = useState({
    price: 449,
    currency: 'INR',
    upiId: '',
    newPin: '',
    customBannerUrl: '',
    customLogoUrl: '',
    whatsappNumber: '',
    address: '',
    googleMapsUrl: '',
    supportEmail: '',
    supportEmail2: '',
    themeColor: '#fbbf24',
    themeStyle: 'DARK',
    cinemaName: '',
    passValidityDays: 30,
    supportMessage: '',
    supportPhone: '',
    supportPhone2: '',
    supportAddress: ''
  });

  const filteredTransactions = transactions.filter((tx: any) => {
    if (!tx.createdAt) return true;
    const dateStr = new Date(tx.createdAt).toISOString().split('T')[0];
    if (txStartDate && dateStr < txStartDate) return false;
    if (txEndDate && dateStr > txEndDate) return false;
    return true;
  });

  const filteredScans = recentScans.filter((scan: any) => {
    if (!scan.usedAt) return true;
    const dateStr = new Date(scan.usedAt).toISOString().split('T')[0];
    if (scanStartDate && dateStr < scanStartDate) return false;
    if (scanEndDate && dateStr > scanEndDate) return false;
    return true;
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/api/admin/stats');
        const data = await res.json();
        if (res.ok) {
          setStats(data.stats);
          setChartData(data.chartData || []);
          setRecentPasses(data.recentPasses);
          setRecentScans(data.recentScans || []);
          if (data.role) setUserRole(data.role);
          if (data.cinemaId) setUserCinemaId(data.cinemaId);
        } else {
          window.location.href = '/login';
        }

        const cinemasRes = await fetch('/api/admin/cinemas');
        const cinemasData = await cinemasRes.json();
        if (cinemasRes.ok) {
          setCinemas(cinemasData.cinemas);
          if (data.role === 'OWNER') {
             // For owners, auto-select their cinema
             setNewStaff(prev => ({ ...prev, cinemaId: data.cinemaId, role: 'CASHIER' }));
             // Fetch their specific cinema settings
             if (data.cinemaId) {
               const cinemaSettingsRes = await fetch(`/api/cinema/${data.cinemaId}/settings`);
               const cinemaSettingsData = await cinemaSettingsRes.json();
               if (cinemaSettingsData.success) {
                 setSettings(prev => ({
                   ...prev,
                   price: cinemaSettingsData.cinema.price || 449,
                   currency: cinemaSettingsData.cinema.currency || 'INR',
                   customBannerUrl: cinemaSettingsData.cinema.customBannerUrl || '',
                   customLogoUrl: cinemaSettingsData.cinema.customLogoUrl || '',
                   whatsappNumber: cinemaSettingsData.cinema.whatsappNumber || '',
                   address: cinemaSettingsData.cinema.address || '',
                   googleMapsUrl: cinemaSettingsData.cinema.googleMapsUrl || '',
                   supportEmail: cinemaSettingsData.cinema.supportEmail || '',
                   supportEmail2: cinemaSettingsData.cinema.supportEmail2 || '',
                   supportPhone2: cinemaSettingsData.cinema.supportPhone2 || '',
                   themeColor: cinemaSettingsData.cinema.themeColor || '#fbbf24',
                   themeStyle: cinemaSettingsData.cinema.themeStyle || 'DARK',
                   upiId: cinemaSettingsData.cinema.upiId || prev.upiId,
                   cinemaName: cinemaSettingsData.cinema.name || ''
                 }));
               }
             }
          } else if (cinemasData.cinemas.length > 0) {
            setNewStaff(prev => ({ ...prev, cinemaId: cinemasData.cinemas[0].id }));
          }
        }

        const staffRes = await fetch('/api/admin/staff');
        const staffData = await staffRes.json();
        if (staffRes.ok) setStaff(staffData.staff);

        const transactionsRes = await fetch('/api/admin/transactions');
        const transactionsData = await transactionsRes.json();
        if (transactionsRes.ok) setTransactions(transactionsData.transactions || []);

        const settingsRes = await fetch('/api/admin/settings');
        const settingsData = await settingsRes.json();
        setSettings(prev => ({ 
          ...prev, 
          price: settingsData.price, 
          currency: settingsData.currency, 
          upiId: settingsData.upiId,
          passValidityDays: settingsData.passValidityDays || 30,
          supportMessage: settingsData.supportMessage || '',
          supportPhone: settingsData.supportPhone || '',
          supportPhone2: settingsData.supportPhone2 || '',
          supportAddress: settingsData.supportAddress || '',
          supportEmail: settingsData.supportEmail || '',
          supportEmail2: settingsData.supportEmail2 || '',
        }));

        const moviesRes = await fetch('/api/admin/movies');
        const moviesData = await moviesRes.json();
        if (moviesRes.ok) {
          setMovies(moviesData.movies);
        }

        const auditRes = await fetch('/api/admin/audit');
        const auditJson = await auditRes.json();
        if (auditRes.ok) {
          setAuditData(auditJson);
        }

        const searchRes = await fetch('/api/admin/search');
        const searchData = await searchRes.json();
        if (searchRes.ok) setSearchResults(searchData.passes || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, []);

  const fetchAuditData = async () => {
    try {
      const res = await fetch(`/api/admin/audit?t=${Date.now()}`);
      const data = await res.json();
      if (res.ok) setAuditData(data);
    } catch (e) {
      console.error(e);
    }
  };

  const exportAuditCSV = () => {
    if (!auditData || !auditData.passes || auditData.passes.length === 0) {
      alert('No data available for today to export.');
      return;
    }
    const headers = ['Time', 'Customer Name', 'Phone', 'Email', 'Cashier', 'Payment Method', 'Amount Paid (₹)'];
    const rows = auditData.passes.map((p: any) => [
      new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      p.name,
      p.phone,
      p.email,
      p.cashier?.username || 'Self / System',
      p.paymentMethod || 'UPI_SOUNDBOX',
      p.pricePaid
    ]);
    downloadExcelCsv(`Daily_Audit_${auditData.audit.date.replace(/\//g, '-')}`, headers, rows);
  };

  const exportAuditPDF = () => {
    if (!auditData || !auditData.passes || auditData.passes.length === 0) {
      alert('No data available for today to generate PDF.');
      return;
    }
    const headers = ['Time', 'Customer Name', 'Phone', 'Issued By', 'Payment Method', 'Amount'];
    const rows = auditData.passes.map((p: any) => [
      new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      p.name,
      p.phone,
      p.cashier?.username || 'Self / System',
      p.paymentMethod || 'UPI_SOUNDBOX',
      `₹${p.pricePaid}`
    ]);
    generatePdfReport({
      title: "Daily Shift Audit & Cashier Ledger",
      subtitle: `Shift Date: ${auditData.audit.date}`,
      dateStr: auditData.audit.date,
      cinemaName: settings.cinemaName || 'Fusion Cinemas',
      summaryCards: [
        { label: "🔊 UPI / Soundbox", value: `₹${auditData.audit.upiTotal.toLocaleString()}`, subtext: `${auditData.audit.upiCount} Pass(es)`, color: "#10b981" },
        { label: "💵 Cash Received", value: `₹${auditData.audit.cashTotal.toLocaleString()}`, subtext: `${auditData.audit.cashCount} Pass(es)`, color: "#d97706" },
        { label: "🎁 Free Complimentary", value: auditData.audit.compCount, subtext: "Complimentary Passes", color: "#2563eb" },
        { label: "💰 Grand Collection", value: `₹${auditData.audit.grandTotal.toLocaleString()}`, subtext: `${auditData.audit.grandCount} Total Issues`, color: "#7c3aed" },
      ],
      headers,
      rows
    });
  };

  const exportTransactionsCSV = () => {
    if (!filteredTransactions || filteredTransactions.length === 0) {
      alert('No transaction records available for the selected date filter to export.');
      return;
    }
    const headers = ['Date', 'Customer Name', 'Email', 'Phone', 'Issued By / Cashier', 'Payment Method', 'Type', 'Amount Paid (₹)', 'Transaction ID', 'Cinema'];
    const rows = filteredTransactions.map((tx: any) => [
      new Date(tx.createdAt).toLocaleString('en-IN'),
      tx.customerName || tx.pass?.name || 'Unknown',
      tx.customerEmail || tx.pass?.email || 'N/A',
      tx.customerPhone || tx.pass?.phone || 'N/A',
      tx.cashierName || tx.cashier?.username || tx.pass?.cashier?.username || 'Online / Self',
      tx.paymentMethod || tx.pass?.paymentMethod || 'UPI_SOUNDBOX',
      tx.type || 'NEW_PASS',
      tx.amount,
      tx.razorpayPaymentId || tx.razorpayOrderId || 'N/A',
      tx.pass?.cinema?.name || 'Online'
    ]);
    downloadExcelCsv(`Financial_Transactions_Ledger_${new Date().toISOString().split('T')[0]}`, headers, rows);
  };

  const exportTransactionsPDF = () => {
    if (!filteredTransactions || filteredTransactions.length === 0) {
      alert('No transaction records available for the selected date filter to generate PDF.');
      return;
    }
    const headers = ['Date', 'Customer Name', 'Phone', 'Cashier', 'Method', 'Type', 'Amount'];
    const rows = filteredTransactions.map((tx: any) => [
      new Date(tx.createdAt).toLocaleDateString('en-IN'),
      tx.customerName || tx.pass?.name || 'Unknown',
      tx.customerPhone || tx.pass?.phone || 'N/A',
      tx.cashierName || tx.cashier?.username || tx.pass?.cashier?.username || 'Online / Self',
      tx.paymentMethod || tx.pass?.paymentMethod || 'UPI_SOUNDBOX',
      tx.type === 'NEW_PASS' ? 'NEW' : 'RENEW',
      `₹${tx.amount}`
    ]);
    generatePdfReport({
      title: "Financial Transaction Ledger",
      subtitle: `Filtered Date Range Transactions: ${filteredTransactions.length}`,
      dateStr: (txStartDate || txEndDate) ? `${txStartDate || 'Start'} to ${txEndDate || 'Present'}` : new Date().toLocaleDateString('en-IN'),
      cinemaName: settings.cinemaName || 'Fusion Cinemas',
      headers,
      rows
    });
  };

  const exportScansCSV = () => {
    if (!filteredScans || filteredScans.length === 0) {
      alert('No scan records available for the selected date filter to export.');
      return;
    }
    const headers = ['Date & Time', 'Customer Name', 'Customer Pass ID', 'Phone', 'Email', 'Movie & Show Time', 'Seat Assigned', 'Cinema', 'Tickets Left'];
    const rows = filteredScans.map((scan: any) => [
      new Date(scan.usedAt).toLocaleString('en-IN'),
      scan.pass?.name || 'Unknown',
      scan.passId || scan.pass?.id || 'N/A',
      scan.pass?.phone || 'N/A',
      scan.pass?.email || 'N/A',
      `${scan.movieName || 'General Entry'} ${scan.showTime ? '(' + scan.showTime + ')' : ''}`.trim(),
      scan.seatNumber || 'N/A',
      scan.pass?.cinema?.name || 'Global System',
      scan.pass?.usesLeft !== undefined ? scan.pass.usesLeft : 'N/A'
    ]);
    downloadExcelCsv(`Scan_History_Log_${new Date().toISOString().split('T')[0]}`, headers, rows);
  };

  const exportAllPassesPDF = () => {
    if (!recentPasses || recentPasses.length === 0) {
      alert('No pass records available to generate PDF.');
      return;
    }
    const headers = ['Customer Name', 'Phone', 'Location', 'Created Date', 'Uses Left', 'Paid'];
    const rows = recentPasses.map((p: any) => {
      const d = p.createdAt ? new Date(p.createdAt) : null;
      const dStr = d && !isNaN(d.getTime()) ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}` : 'N/A';
      return [
        p.name,
        p.phone,
        p.cinema?.name || 'Global',
        dStr,
        `${p.usesLeft} / ${p.totalLimit}`,
        `₹${p.pricePaid}`
      ];
    });
    generatePdfReport({
      title: "All-Time VIP Pass Holders Report",
      subtitle: `Total Registered Pass Holders: ${recentPasses.length}`,
      dateStr: new Date().toLocaleDateString('en-IN'),
      cinemaName: settings.cinemaName || 'Fusion Cinemas',
      headers,
      rows
    });
  };

  const exportTodayScansPDF = async () => {
    try {
      setLoading(true);
      const listToExport = filteredScans.length > 0 ? filteredScans : recentScans;
      if (listToExport.length === 0) {
        alert("No scan records available for the selected filter.");
        setLoading(false);
        return;
      }

      const headers = ['Time', 'Customer Name', 'Customer Pass ID', 'Location', 'Movie Scanned', 'Seat', 'Tickets Left'];
      const rows = listToExport.map((scan: any) => {
        const d = new Date(scan.usedAt);
        const timeStr = !isNaN(d.getTime()) 
          ? d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true }) 
          : 'N/A';

        return [
          timeStr,
          scan.pass?.name || 'Unknown',
          scan.passId || scan.pass?.id || 'N/A',
          scan.pass?.cinema?.name || 'Online / Global',
          scan.movieName || 'Movie Entry',
          scan.seatNumber || 'N/A',
          scan.pass?.usesLeft !== undefined ? scan.pass.usesLeft : 'N/A'
        ];
      });

      const dateDisplay = (scanStartDate || scanEndDate) ? `${scanStartDate || 'Start'} to ${scanEndDate || 'Present'}` : new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' });

      generatePdfReport({
        title: "Scan History & Admissions Log",
        subtitle: `Total Scans Processed: ${listToExport.length}`,
        dateStr: dateDisplay,
        cinemaName: settings.cinemaName || 'Fusion Cinemas',
        summaryCards: [
          { label: "🎟️ Scans Today", value: listToExport.length, subtext: "Admissions Granted", color: "#10b981" },
          { label: "📍 Active Location", value: settings.cinemaName || 'All Cinema Branches', color: "#fbbf24" }
        ],
        headers,
        rows
      });
    } catch (err) {
      console.error(err);
      alert("Failed to generate PDF for today's scans.");
    } finally {
      setLoading(false);
    }
  };

  // Clear toasts after 4 seconds
  useEffect(() => {
    if (success || error) {
      const timer = setTimeout(() => {
        setSuccess('');
        setError('');
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [success, error]);

  const handleSaveMovie = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');
    try {
      const res = await fetch('/api/admin/movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMovie),
      });
      if (res.ok) {
        const data = await res.json();
        setMovies(prev => {
          const filtered = prev.filter(m => 
            m.id !== data.movie.id && 
            m.movieName.toLowerCase().trim() !== data.movie.movieName.toLowerCase().trim()
          );
          return [data.movie, ...filtered];
        });
        setNewMovie({ movieName: '', message: '' });
        setSuccess('Movie greeting saved successfully!');
      } else {
        const errData = await res.json();
        setError(errData.error || 'Failed to add movie');
      }
    } catch (err) {
      setError('Connection error while saving movie.');
    }
    setLoading(false);
  };

  const handleDeleteMovie = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this movie greeting?')) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      let res = await fetch(`/api/admin/movies/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) {
        res = await fetch('/api/admin/movies', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id })
        });
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMovies(prev => prev.filter(m => m.id !== id && m.movieName !== id));
        setSuccess('Movie deleted successfully!');
      } else {
        setError(data.error || 'Failed to delete movie greeting');
      }
    } catch (err) {
      setError('Connection error while deleting movie.');
    }
    setLoading(false);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setSearching(true);
    setError('');
    
    try {
      const res = await fetch(`/api/admin/search${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`);
      const data = await res.json();
      
      if (res.ok) {
        setSearchResults(data.passes || []);
        if (data.passes.length === 0 && searchQuery) {
          setError('No customers found matching that query.');
        }
      } else {
        setError(data.error || 'Failed to fetch users');
      }
    } catch (err) {
      setError('Connection error while fetching users.');
    }
    setSearching(false);
  };

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess('');
    setError('');

    try {
      if (userRole === 'OWNER') {
        // Update Owner Settings
        const res = await fetch(`/api/cinema/${userCinemaId}/settings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            price: settings.price,
            currency: settings.currency,
            customBannerUrl: settings.customBannerUrl,
            customLogoUrl: settings.customLogoUrl,
            whatsappNumber: settings.whatsappNumber,
            address: settings.address,
            googleMapsUrl: settings.googleMapsUrl,
            supportEmail: settings.supportEmail,
            supportEmail2: settings.supportEmail2,
            supportPhone2: settings.supportPhone2,
            themeColor: settings.themeColor,
            themeStyle: settings.themeStyle,
            upiId: settings.upiId,
            name: settings.cinemaName
          })
        });
        const data = await res.json();
        if (res.ok) {
          setSuccess('Cinema settings updated successfully!');
        } else {
          setError(data.error || 'Failed to update settings');
        }
      } else {
        // Update Global Settings
        const res = await fetch('/api/admin/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            newPrice: settings.price,
            newCurrency: settings.currency,
            newUpiId: settings.upiId,
            whatsappNumber: settings.whatsappNumber,
            cinemaName: settings.cinemaName,
            customLogoUrl: settings.customLogoUrl,
            customBannerUrl: settings.customBannerUrl,
            passValidityDays: settings.passValidityDays,
            supportMessage: settings.supportMessage,
            supportPhone: settings.supportPhone,
            supportPhone2: settings.supportPhone2,
            supportAddress: settings.supportAddress,
            supportEmail: settings.supportEmail,
            supportEmail2: settings.supportEmail2,
            address: settings.address,
            googleMapsUrl: settings.googleMapsUrl,
            themeColor: settings.themeColor,
            themeStyle: settings.themeStyle
          })
        });
        const data = await res.json();
  
        if (res.ok) {
          setSuccess('Settings updated successfully!');
        } else {
          setError(data.error || 'Failed to update settings');
        }
      }
    } catch (err) {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleDeleteCinema = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this cinema? This cannot be undone.')) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/cinemas', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const data = await res.json();
      if (res.ok) {
        setCinemas(cinemas.filter(c => c.id !== id));
        setSuccess('Cinema deleted successfully');
      } else {
        setError(data.error || 'Failed to delete cinema');
      }
    } catch {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleDeleteStaff = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this staff account?')) return;
    setLoading(true);
    try {
      const res = await fetch('/api/admin/staff', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const data = await res.json();
      if (res.ok) {
        setStaff(staff.filter(s => s.id !== id));
        setSuccess('Staff account deleted successfully');
      } else {
        setError(data.error || 'Failed to delete staff');
      }
    } catch {
      setError('Connection error');
    }
    setLoading(false);
  };

  const [editingCinemaId, setEditingCinemaId] = useState<string | null>(null);
  const [editingCinemaName, setEditingCinemaName] = useState('');

  const handleRenameCinema = async (id: string) => {
    if (!editingCinemaName.trim()) return;
    setLoading(true);
    setSuccess('');
    setError('');
    try {
      const res = await fetch('/api/admin/cinemas', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name: editingCinemaName.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setCinemas(cinemas.map(c => c.id === id ? { ...c, name: data.cinema.name } : c));
        setEditingCinemaId(null);
        setEditingCinemaName('');
        setSuccess('Cinema name updated successfully!');
      } else {
        setError(data.error || 'Failed to update cinema name');
      }
    } catch {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleAddCinema = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCinemaName) {
      setError('Cinema name is required');
      return;
    }
    setLoading(true);
    
    try {
      const res = await fetch('/api/admin/cinemas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCinemaName })
      });
      const data = await res.json();
      if (res.ok) {
        setCinemas([...cinemas, data.cinema]);
        setNewCinemaName('');
        setSuccess('Cinema added successfully!');
      } else {
        setError(data.error || 'Failed to add cinema');
      }
    } catch (err) {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaff.username || !newStaff.password || !newStaff.email || !newStaff.cinemaId) {
      setError('All fields including email are required');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newStaff)
      });
      const data = await res.json();
      if (res.ok) {
        // Optimistically add to staff list, we need to find the cinema name to display it
        const assignedCinema = cinemas.find(c => c.id === newStaff.cinemaId);
        setStaff([{ ...data.user, cinema: assignedCinema }, ...staff]);
        setNewStaff({ username: '', password: '', email: '', cinemaId: userRole === 'OWNER' ? userCinemaId : (cinemas[0]?.id || ''), role: 'CASHIER' });
        setSuccess('Account added successfully!');
      } else {
        setError(data.error || 'Failed to add cashier');
      }
    } catch (err) {
      setError('Connection error');
    }
    setLoading(false);
  };

  const handleCopyLink = (cinemaId: string) => {
    const url = `${window.location.origin}/?cinemaId=${cinemaId}`;
    navigator.clipboard.writeText(url);
    setSuccess('Link copied to clipboard!');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: '#020617', color: '#f8fafc', fontFamily: "'Inter', sans-serif" }}>
      <style dangerouslySetInnerHTML={{__html: `
        .sidebar-btn { transition: all 0.2s; }
        .sidebar-btn:hover { background-color: rgba(255,255,255,0.05); color: #f8fafc !important; }
        .ux-input { transition: all 0.2s; }
        .ux-input:focus { border-color: #fbbf24 !important; box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.2) !important; outline: none; }
        .stat-card { transition: all 0.3s ease; }
        .stat-card:hover { transform: translateY(-5px); box-shadow: 0 15px 35px rgba(0,0,0,0.6); border-color: rgba(251, 191, 36, 0.3) !important; }
        .admin-glass-panel { background: rgba(15, 23, 42, 0.4) !important; backdrop-filter: blur(20px) !important; border: 1px solid rgba(255,255,255,0.05) !important; box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3) !important; transition: all 0.3s ease; border-radius: 24px; padding: 2rem; }
        .admin-glass-panel:hover { border-color: rgba(255,255,255,0.15) !important; }
        @keyframes slideInRight { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}} />
      {/* Sidebar Navigation */}
      <aside style={{ 
        width: '280px', 
        backgroundColor: '#0f172a', 
        borderRight: '1px solid rgba(255,255,255,0.05)', 
        display: 'flex', 
        flexDirection: 'column',
        padding: '2rem 1.5rem',
        boxShadow: '10px 0 30px rgba(0,0,0,0.5)',
        zIndex: 10
      }}>
        <div style={{ marginBottom: '3rem', paddingLeft: '0.5rem' }}>
          <h2 style={{ color: '#fbbf24', fontSize: '1.5rem', fontWeight: '800', letterSpacing: '1px', margin: 0 }}>
            {userRole === 'OWNER' ? '🎬 CINEMA HQ' : '⚙️ FUSION ADMIN'}
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '0.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Management Console</p>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('OVERVIEW')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'OVERVIEW' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'OVERVIEW' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'OVERVIEW' ? '700' : '500',
            }}
          >
            📊 Dashboard Overview
          </button>
          
          <button 
            className="sidebar-btn"
            onClick={() => { setActiveTab('AUDIT'); fetchAuditData(); }}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'AUDIT' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'AUDIT' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'AUDIT' ? '700' : '500',
            }}
          >
            🧾 Daily Audit & Cashier Ledger
          </button>
          
          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('TRANSACTIONS')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'TRANSACTIONS' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'TRANSACTIONS' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'TRANSACTIONS' ? '700' : '500',
            }}
          >
            💳 Transaction Ledger
          </button>
          
          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('SCANS')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'SCANS' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'SCANS' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'SCANS' ? '700' : '500',
            }}
          >
            📱 Scan History
          </button>
          
          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('MOVIES')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'MOVIES' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'MOVIES' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'MOVIES' ? '700' : '500',
            }}
          >
            🎬 Movies & Greetings
          </button>
          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('LOCATIONS')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'LOCATIONS' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'LOCATIONS' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'LOCATIONS' ? '700' : '500',
            }}
          >
            📍 Locations & Staff
          </button>

          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('LOOKUP')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'LOOKUP' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'LOOKUP' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'LOOKUP' ? '700' : '500',
            }}
          >
            🔍 Customer Lookup
          </button>

          <button 
            className="sidebar-btn"
            onClick={() => setActiveTab('SETTINGS')}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', borderRadius: '12px',
              backgroundColor: activeTab === 'SETTINGS' ? 'rgba(251, 191, 36, 0.1)' : 'transparent',
              color: activeTab === 'SETTINGS' ? '#fbbf24' : '#cbd5e1',
              border: 'none', cursor: 'pointer', textAlign: 'left', fontWeight: activeTab === 'SETTINGS' ? '700' : '500',
            }}
          >
            🎨 Branding & Settings
          </button>
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: 'auto' }}>
          <button className="portal-btn portal-btn-secondary" style={{ width: '100%', padding: '1rem', fontSize: '0.9rem', justifyContent: 'center' }} onClick={() => window.location.href = '/cashier'}>
            Go to Cashier Portal
          </button>
          <button className="portal-btn portal-btn-danger" style={{ width: '100%', padding: '1rem', fontSize: '0.9rem', justifyContent: 'center', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' }} onClick={handleLogout}>
            Logout Securely
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main style={{ flex: 1, padding: '3rem 4rem', overflowY: 'auto', position: 'relative' }}>
        
        {/* Decorative Background Glow */}
        <div style={{ position: 'absolute', top: '-10%', right: '-10%', width: '50%', height: '50%', background: 'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }}></div>
        <div style={{ position: 'absolute', bottom: '-10%', left: '-10%', width: '50%', height: '50%', background: 'radial-gradient(circle, rgba(251, 191, 36, 0.1) 0%, transparent 70%)', pointerEvents: 'none', zIndex: 0 }}></div>

        <div style={{ position: 'relative', zIndex: 1, maxWidth: '1200px', margin: '0 auto' }}>
          
          <header className="flex-center mb-4" style={{ justifyContent: 'space-between' }}>
            <div>
              <h1 style={{ fontSize: '2.5rem', fontWeight: '800', margin: '0 0 0.5rem 0', color: '#ffffff' }}>
                {activeTab === 'OVERVIEW' && 'Financial Overview'}
                {activeTab === 'TRANSACTIONS' && 'Transaction Ledger'}
                {activeTab === 'MOVIES' && 'Movies & Custom Greetings'}
                {activeTab === 'LOCATIONS' && 'Locations & Staff Management'}
                {activeTab === 'SETTINGS' && 'System Configuration'}
              </h1>
              <p style={{ color: '#94a3b8', fontSize: '1.1rem', margin: 0 }}>
                {activeTab === 'OVERVIEW' && 'Real-time revenue analytics and transaction history.'}
                {activeTab === 'TRANSACTIONS' && 'Monitor all digital pass purchases and renewals.'}
                {activeTab === 'MOVIES' && 'Add movies playing at your cinema and set custom welcome messages.'}
                {activeTab === 'LOCATIONS' && 'Manage your cinema branches and cashier accounts.'}
                {activeTab === 'SETTINGS' && 'Customize your checkout experience and landing page.'}
              </p>
            </div>
            {activeTab === 'OVERVIEW' && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button 
                  onClick={exportTodayScansPDF} 
                  className="portal-btn portal-btn-primary" 
                  style={{ padding: '0.65rem 1.1rem', borderRadius: '8px', fontSize: '0.85rem' }}
                >
                  📄 Today&apos;s Scans (PDF)
                </button>
                <a href="/api/admin/export/today" download className="portal-btn portal-btn-secondary" style={{ padding: '0.65rem 1.1rem', borderRadius: '8px', fontSize: '0.85rem', textDecoration: 'none' }}>
                  📊 Today&apos;s Scans (Excel)
                </a>
                <button 
                  onClick={exportAllPassesPDF} 
                  className="portal-btn portal-btn-secondary" 
                  style={{ padding: '0.65rem 1.1rem', borderRadius: '8px', fontSize: '0.85rem', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)' }}
                >
                  📄 All Passes (PDF)
                </button>
                <a href="/api/admin/export" download className="portal-btn portal-btn-secondary" style={{ padding: '0.65rem 1.1rem', borderRadius: '8px', fontSize: '0.85rem', textDecoration: 'none' }}>
                  📊 All-Time Data (Excel)
                </a>
              </div>
            )}
          </header>

          {/* OVERVIEW TAB */}
          {activeTab === 'OVERVIEW' && (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              
              {/* Premium Stat Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                <div className="stat-card" style={{ background: 'linear-gradient(145deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.7) 100%)', border: '1px solid rgba(255,255,255,0.1)', padding: '2rem', borderRadius: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
                  <div style={{ color: '#94a3b8', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem', fontWeight: '600' }}>Total Revenue</div>
                  <div style={{ fontSize: '3rem', fontWeight: '900', background: 'linear-gradient(to right, #34d399, #10b981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                    {settings.currency === 'INR' ? '₹' : '$'}{stats.totalRevenue.toLocaleString()}
                  </div>
                </div>
                
                <div className="stat-card" style={{ background: 'linear-gradient(145deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.7) 100%)', border: '1px solid rgba(255,255,255,0.1)', padding: '2rem', borderRadius: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
                  <div style={{ color: '#94a3b8', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem', fontWeight: '600' }}>Cards Sold</div>
                  <div style={{ fontSize: '3rem', fontWeight: '900', color: '#f8fafc' }}>
                    {stats.totalCards.toLocaleString()}
                  </div>
                </div>

                <div className="stat-card" style={{ background: 'linear-gradient(145deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.7) 100%)', border: '1px solid rgba(255,255,255,0.1)', padding: '2rem', borderRadius: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
                  <div style={{ color: '#94a3b8', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '0.5rem', fontWeight: '600' }}>Total Scans / Uses</div>
                  <div style={{ fontSize: '3rem', fontWeight: '900', color: '#fbbf24' }}>
                    {stats.totalUses.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Chart & Ledger Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2.5rem', alignItems: 'stretch' }}>
                
                <div className="admin-glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: '#f8fafc', marginBottom: '1.5rem' }}>Revenue Trend (Last 7 Days)</h3>
                  <div style={{ flex: 1, minHeight: '350px', minWidth: 0 }}>
                    <ResponsiveContainer width="100%" height="100%" minHeight={0} minWidth={0}>
                      <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey="date" stroke="#64748b" axisLine={false} tickLine={false} dy={10} fontSize={12} />
                        <YAxis stroke="#64748b" axisLine={false} tickLine={false} dx={-10} fontSize={12} tickFormatter={(value) => `${settings.currency === 'INR' ? '₹' : '$'}${value}`} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#020617', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', boxShadow: '0 10px 25px rgba(0,0,0,0.8)' }}
                          itemStyle={{ color: '#fbbf24', fontWeight: 'bold' }}
                          labelStyle={{ color: '#94a3b8', marginBottom: '0.5rem' }}
                        />
                        <Line type="monotone" dataKey="revenue" stroke="#fbbf24" strokeWidth={4} dot={{ fill: '#fbbf24', r: 4, strokeWidth: 0 }} activeDot={{ r: 8, stroke: 'rgba(251, 191, 36, 0.3)', strokeWidth: 4 }} name="Revenue" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <button className="admin-glass-panel stat-card" onClick={() => setActiveTab('TRANSACTIONS')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.5rem', cursor: 'pointer', textAlign: 'left', border: 'none', width: '100%' }}>
                    <div>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: '#f8fafc', margin: '0 0 0.5rem 0' }}>Transaction Ledger</h3>
                      <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.9rem' }}>View all recent purchases and pass renewals.</p>
                    </div>
                    <div style={{ fontSize: '1.5rem' }}>➡️</div>
                  </button>

                  <button className="admin-glass-panel stat-card" onClick={() => setActiveTab('SCANS')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.5rem', cursor: 'pointer', textAlign: 'left', border: 'none', width: '100%' }}>
                    <div>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: '#f8fafc', margin: '0 0 0.5rem 0' }}>Scan History</h3>
                      <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.9rem' }}>View the live scanner log and usage history.</p>
                    </div>
                    <div style={{ fontSize: '1.5rem' }}>➡️</div>
                  </button>

                  <button className="admin-glass-panel stat-card" onClick={() => setActiveTab('LOOKUP')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.5rem', cursor: 'pointer', textAlign: 'left', border: 'none', width: '100%' }}>
                    <div>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: '#f8fafc', margin: '0 0 0.5rem 0' }}>Users Directory</h3>
                      <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.9rem' }}>View and manage VIP Pass Holders.</p>
                    </div>
                    <div style={{ fontSize: '1.5rem' }}>➡️</div>
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* DAILY AUDIT & CASHIER LEDGER TAB */}
          {activeTab === 'AUDIT' && (
            <div className="animate-fade-in flex-col" style={{ gap: '2rem' }}>
              <div className="admin-glass-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div>
                    <h3 className="section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      🧾 Today&apos;s End-of-Day Audit & Cashier Ledger
                    </h3>
                    <p style={{ color: '#94a3b8', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>
                      Daily cashier shift reconciliation & payment method audit ({auditData?.audit?.date || 'Today'}).
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button onClick={fetchAuditData} className="portal-btn portal-btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                      🔄 Refresh
                    </button>
                    <button onClick={exportAuditCSV} className="portal-btn portal-btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                      📊 Export Excel / CSV
                    </button>
                    <button onClick={exportAuditPDF} className="portal-btn portal-btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)' }}>
                      📄 Export PDF Report
                    </button>
                  </div>
                </div>

                {auditData && auditData.audit ? (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1.25rem', marginBottom: '2rem' }}>
                      <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '1.25rem', borderRadius: '16px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#34d399', fontWeight: 'bold' }}>🔊 UPI SOUNDBOX</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>₹{auditData.audit.upiTotal.toLocaleString()}</div>
                        <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.2rem' }}>{auditData.audit.upiCount} Pass(es)</div>
                      </div>

                      <div style={{ background: 'rgba(251, 191, 36, 0.1)', border: '1px solid rgba(251, 191, 36, 0.3)', padding: '1.25rem', borderRadius: '16px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#fbbf24', fontWeight: 'bold' }}>💵 CASH RECEIVED</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>₹{auditData.audit.cashTotal.toLocaleString()}</div>
                        <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.2rem' }}>{auditData.audit.cashCount} Pass(es)</div>
                      </div>

                      <div style={{ background: 'rgba(168, 85, 247, 0.1)', border: '1px solid rgba(168, 85, 247, 0.3)', padding: '1.25rem', borderRadius: '16px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#c084fc', fontWeight: 'bold' }}>💳 RAZORPAY ONLINE</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>₹{(auditData.audit.onlineTotal || 0).toLocaleString()}</div>
                        <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.2rem' }}>{auditData.audit.onlineCount || 0} Pass(es)</div>
                      </div>

                      <div style={{ background: 'rgba(59, 130, 246, 0.1)', border: '1px solid rgba(59, 130, 246, 0.3)', padding: '1.25rem', borderRadius: '16px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#60a5fa', fontWeight: 'bold' }}>🎁 COMPLIMENTARY</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>{auditData.audit.compCount}</div>
                        <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.2rem' }}>Free Issues</div>
                      </div>

                      <div style={{ background: 'rgba(236, 72, 153, 0.1)', border: '1px solid rgba(236, 72, 153, 0.3)', padding: '1.25rem', borderRadius: '16px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#f472b6', fontWeight: 'bold' }}>💰 TOTAL COLLECTED</div>
                        <div style={{ fontSize: '1.75rem', fontWeight: '800', color: '#ffffff', marginTop: '0.25rem' }}>₹{auditData.audit.grandTotal.toLocaleString()}</div>
                        <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.2rem' }}>{auditData.audit.grandCount} Total Issue(s)</div>
                      </div>
                    </div>

                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                            <th style={{ padding: '1rem', color: '#94a3b8' }}>Time</th>
                            <th style={{ padding: '1rem', color: '#94a3b8' }}>Customer Name</th>
                            <th style={{ padding: '1rem', color: '#94a3b8' }}>Phone / Email</th>
                            <th style={{ padding: '1rem', color: '#94a3b8' }}>Staff / Cashier</th>
                            <th style={{ padding: '1rem', color: '#94a3b8' }}>Payment Method</th>
                            <th style={{ padding: '1rem', color: '#94a3b8', textAlign: 'right' }}>Amount Paid</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(!auditData.passes || auditData.passes.length === 0) ? (
                            <tr>
                              <td colSpan={6} style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                                No passes or payments recorded today yet.
                              </td>
                            </tr>
                          ) : (
                            auditData.passes.map((p: any) => {
                              const method = (p.paymentMethod || '').toUpperCase();
                              let methodBadge = <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '4px 10px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 'bold' }}>🔊 UPI / Soundbox</span>;
                              if (method === 'CASH') {
                                methodBadge = <span style={{ background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', padding: '4px 10px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 'bold' }}>💵 Cash</span>;
                              } else if (method === 'COMPLIMENTARY' || p.pricePaid === 0) {
                                methodBadge = <span style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', padding: '4px 10px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 'bold' }}>🎁 Complimentary</span>;
                              } else if (method.includes('ONLINE') || method.includes('RAZORPAY')) {
                                methodBadge = <span style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', padding: '4px 10px', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 'bold' }}>💳 Online</span>;
                              }

                              return (
                                <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                  <td style={{ padding: '1rem', color: '#cbd5e1' }}>
                                    {new Date(p.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                                  </td>
                                  <td style={{ padding: '1rem', fontWeight: '600', color: '#f8fafc' }}>
                                    {p.name}
                                  </td>
                                  <td style={{ padding: '1rem', color: '#9ca3af', fontSize: '0.85rem' }}>
                                    <div>{p.phone}</div>
                                    <div style={{ fontSize: '0.75rem', opacity: 0.7 }}>{p.email}</div>
                                  </td>
                                  <td style={{ padding: '1rem', color: '#cbd5e1', fontSize: '0.85rem' }}>👤 {p.cashier?.username || 'Self / Admin'}</td>
                                  <td style={{ padding: '1rem' }}>
                                    {methodBadge}
                                  </td>
                                  <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 'bold', color: p.pricePaid > 0 ? '#10b981' : '#9ca3af' }}>
                                    {settings.currency === 'INR' ? '₹' : '$'}{p.pricePaid}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div style={{ padding: '3rem', textAlign: 'center', color: '#94a3b8' }}>
                    Loading audit ledger data...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TRANSACTIONS TAB */}
          {activeTab === 'TRANSACTIONS' && (
            <div className="animate-fade-in flex-col" style={{ gap: '2rem' }}>
              <div className="admin-glass-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 className="section-title" style={{ margin: 0 }}>Transaction Ledger</h3>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.2rem' }}>{filteredTransactions.length} of {transactions.length} records found</div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button onClick={exportTransactionsCSV} className="portal-btn portal-btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                      📊 Export Excel / CSV
                    </button>
                    <button onClick={exportTransactionsPDF} className="portal-btn portal-btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)' }}>
                      📄 Export PDF Report
                    </button>
                  </div>
                </div>

                {/* Custom Date Range Filter for Transactions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', background: 'rgba(0,0,0,0.3)', padding: '1rem 1.25rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 'bold' }}>📅 From:</span>
                    <input 
                      type="date" 
                      value={txStartDate} 
                      onChange={e => setTxStartDate(e.target.value)} 
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)', color: '#f8fafc', padding: '0.4rem 0.75rem', borderRadius: '8px', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 'bold' }}>📅 To:</span>
                    <input 
                      type="date" 
                      value={txEndDate} 
                      onChange={e => setTxEndDate(e.target.value)} 
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)', color: '#f8fafc', padding: '0.4rem 0.75rem', borderRadius: '8px', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button onClick={() => { const today = new Date().toISOString().split('T')[0]; setTxStartDate(today); setTxEndDate(today); }} style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)', cursor: 'pointer', fontWeight: 'bold' }}>Today</button>
                    <button onClick={() => { const y = new Date(); y.setDate(y.getDate() - 1); const yStr = y.toISOString().split('T')[0]; setTxStartDate(yStr); setTxEndDate(yStr); }} style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.08)', color: '#cbd5e1', border: '1px solid rgba(255, 255, 255, 0.15)', cursor: 'pointer' }}>Yesterday</button>
                    <button onClick={() => { const now = new Date(); const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`; setTxStartDate(startOfMonth); setTxEndDate(now.toISOString().split('T')[0]); }} style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.08)', color: '#cbd5e1', border: '1px solid rgba(255, 255, 255, 0.15)', cursor: 'pointer' }}>This Month</button>
                    {(txStartDate || txEndDate) && (
                      <button onClick={() => { setTxStartDate(''); setTxEndDate(''); }} style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', cursor: 'pointer' }}>Clear Filter</button>
                    )}
                  </div>
                </div>
                
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        <th style={{ padding: '1rem 0' }}>Date</th>
                        <th style={{ padding: '1rem 0' }}>Customer</th>
                        <th style={{ padding: '1rem 0' }}>Issued By / Cashier</th>
                        <th style={{ padding: '1rem 0' }}>Payment Method</th>
                        <th style={{ padding: '1rem 0' }}>Type</th>
                        <th style={{ padding: '1rem 0' }}>Amount</th>
                        <th style={{ padding: '1rem 0' }}>Transaction ID</th>
                        <th style={{ padding: '1rem 0' }}>Cinema</th>
                        <th style={{ padding: '1rem 0' }}>Uses Left</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ padding: '2rem 0', textAlign: 'center', color: '#64748b' }}>No transactions match the selected filter.</td>
                        </tr>
                      ) : (
                        filteredTransactions.map((tx: any) => {
                          const method = (tx.paymentMethod || tx.pass?.paymentMethod || '').toUpperCase();
                          let methodBadge = <span style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', padding: '3px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>🔊 UPI Soundbox</span>;
                          if (method === 'CASH') {
                            methodBadge = <span style={{ background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', padding: '3px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>💵 Cash</span>;
                          } else if (method === 'COMPLIMENTARY' || tx.amount === 0) {
                            methodBadge = <span style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', padding: '3px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>🎁 Free</span>;
                          } else if (method === 'RAZORPAY' || method.includes('ONLINE') || method.includes('RAZORPAY') || tx.razorpayOrderId) {
                            methodBadge = <span style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#c084fc', padding: '3px 8px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 'bold' }}>💳 Razorpay Online</span>;
                          }

                          const cashierName = tx.cashierName || tx.cashier?.username || tx.pass?.cashier?.username || 'Online / Self';

                          return (
                            <tr key={tx.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#f8fafc', fontSize: '0.9rem' }}>
                              <td style={{ padding: '1rem 0', color: '#cbd5e1' }}>{new Date(tx.createdAt).toLocaleString()}</td>
                              <td style={{ padding: '1rem 0' }}>
                                <div style={{ fontWeight: '500' }}>{tx.customerName || tx.pass?.name || 'Deleted Pass Holder'}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{tx.customerEmail || tx.pass?.email || ''}</div>
                              </td>
                              <td style={{ padding: '1rem 0', color: '#fbbf24', fontWeight: '600' }}>
                                👤 {cashierName}
                              </td>
                              <td style={{ padding: '1rem 0' }}>
                                {methodBadge}
                              </td>
                              <td style={{ padding: '1rem 0' }}>
                                <span style={{ 
                                  padding: '0.25rem 0.6rem', 
                                  borderRadius: '999px', 
                                  fontSize: '0.7rem', 
                                  fontWeight: 'bold', 
                                  backgroundColor: tx.type === 'NEW_PASS' ? 'rgba(52, 211, 153, 0.2)' : 'rgba(96, 165, 250, 0.2)',
                                  color: tx.type === 'NEW_PASS' ? '#34d399' : '#60a5fa'
                                }}>
                                  {tx.type === 'NEW_PASS' ? 'NEW PASS' : 'RENEWAL'}
                                </span>
                              </td>
                              <td style={{ padding: '1rem 0', fontWeight: 'bold', color: '#10b981' }}>{settings.currency === 'INR' ? '₹' : '$'}{tx.amount}</td>
                              <td style={{ padding: '1rem 0', fontFamily: 'monospace', fontSize: '0.8rem', color: '#94a3b8' }}>
                                <div>{tx.razorpayPaymentId || 'N/A'}</div>
                                <div style={{ fontSize: '0.7rem', opacity: 0.6 }}>{tx.razorpayOrderId}</div>
                              </td>
                              <td style={{ padding: '1rem 0', color: '#cbd5e1' }}>{tx.pass?.cinema?.name || 'Online'}</td>
                              <td style={{ padding: '1rem 0', fontWeight: '600', color: '#fbbf24' }}>{tx.pass?.usesLeft !== undefined ? `${tx.pass.usesLeft} Left` : 'N/A'}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SCANS TAB */}
          {activeTab === 'SCANS' && (
            <div className="animate-fade-in flex-col" style={{ gap: '2rem' }}>
              <div className="admin-glass-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                  <div>
                    <h3 className="section-title" style={{ margin: 0 }}>Scan History & Usage Log</h3>
                    <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.2rem' }}>{filteredScans.length} of {recentScans.length} scans found</div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button onClick={exportScansCSV} className="portal-btn portal-btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                      📊 Export Excel / CSV
                    </button>
                    <button onClick={exportTodayScansPDF} className="portal-btn portal-btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)' }}>
                      📄 Export PDF Report
                    </button>
                  </div>
                </div>

                {/* Custom Date Range Filter for Scan History */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap', background: 'rgba(0,0,0,0.3)', padding: '1rem 1.25rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 'bold' }}>📅 From:</span>
                    <input 
                      type="date" 
                      value={scanStartDate} 
                      onChange={e => setScanStartDate(e.target.value)} 
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)', color: '#f8fafc', padding: '0.4rem 0.75rem', borderRadius: '8px', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 'bold' }}>📅 To:</span>
                    <input 
                      type="date" 
                      value={scanEndDate} 
                      onChange={e => setScanEndDate(e.target.value)} 
                      style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)', color: '#f8fafc', padding: '0.4rem 0.75rem', borderRadius: '8px', fontSize: '0.85rem', outline: 'none' }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <button onClick={() => { const today = new Date().toISOString().split('T')[0]; setScanStartDate(today); setScanEndDate(today); }} style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)', cursor: 'pointer', fontWeight: 'bold' }}>Today</button>
                    <button onClick={() => { const y = new Date(); y.setDate(y.getDate() - 1); const yStr = y.toISOString().split('T')[0]; setScanStartDate(yStr); setScanEndDate(yStr); }} style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.08)', color: '#cbd5e1', border: '1px solid rgba(255, 255, 255, 0.15)', cursor: 'pointer' }}>Yesterday</button>
                    <button onClick={() => { const now = new Date(); const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`; setScanStartDate(startOfMonth); setScanEndDate(now.toISOString().split('T')[0]); }} style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(255, 255, 255, 0.08)', color: '#cbd5e1', border: '1px solid rgba(255, 255, 255, 0.15)', cursor: 'pointer' }}>This Month</button>
                    {(scanStartDate || scanEndDate) && (
                      <button onClick={() => { setScanStartDate(''); setScanEndDate(''); }} style={{ padding: '0.4rem 0.75rem', fontSize: '0.75rem', borderRadius: '6px', background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', cursor: 'pointer' }}>Clear Filter</button>
                    )}
                  </div>
                </div>
                
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px' }}>
                        <th style={{ padding: '1rem 0' }}>Date & Time</th>
                        <th style={{ padding: '1rem 0' }}>Customer Details & Pass ID</th>
                        <th style={{ padding: '1rem 0' }}>Movie & Show Time</th>
                        <th style={{ padding: '1rem 0' }}>Seat Assigned</th>
                        <th style={{ padding: '1rem 0' }}>Cinema</th>
                        <th style={{ padding: '1rem 0' }}>Uses Left</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredScans.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ padding: '2rem 0', textAlign: 'center', color: '#64748b' }}>No scans match the selected filter.</td>
                        </tr>
                      ) : (
                        filteredScans.map((scan: any) => (
                          <tr key={scan.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#f8fafc', fontSize: '0.9rem' }}>
                            <td style={{ padding: '1rem 0', color: '#cbd5e1' }}>{new Date(scan.usedAt).toLocaleString()}</td>
                            <td style={{ padding: '1rem 0' }}>
                              <div style={{ fontWeight: '600', color: '#f8fafc' }}>{scan.pass?.name || 'Unknown VIP'}</div>
                              <div style={{ fontSize: '0.75rem', fontFamily: 'monospace', color: '#fbbf24', marginTop: '0.2rem' }}>
                                🆔 Pass ID: {scan.passId || scan.pass?.id || 'N/A'}
                              </div>
                              {(scan.pass?.phone || scan.pass?.email) && (
                                <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.1rem' }}>
                                  📞 {scan.pass?.phone || ''} {scan.pass?.email ? `| 📧 ${scan.pass.email}` : ''}
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '1rem 0', color: '#60a5fa', fontWeight: '500' }}>
                              {scan.movieName || 'General Entry'} {scan.showTime ? `(${scan.showTime})` : ''}
                            </td>
                            <td style={{ padding: '1rem 0', color: '#fbbf24', fontWeight: '600' }}>
                              {scan.seatNumber ? scan.seatNumber : 'N/A'}
                            </td>
                            <td style={{ padding: '1rem 0', color: '#cbd5e1' }}>{scan.pass?.cinema?.name || 'Global System'}</td>
                            <td style={{ padding: '1rem 0' }}>
                              <span style={{ 
                                padding: '0.25rem 0.6rem', 
                                borderRadius: '999px', 
                                fontSize: '0.8rem', 
                                fontWeight: 'bold', 
                                backgroundColor: scan.pass?.usesLeft > 0 ? 'rgba(52, 211, 153, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                                color: scan.pass?.usesLeft > 0 ? '#34d399' : '#ef4444'
                              }}>
                                {scan.pass?.usesLeft} Uses Left
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* LOCATIONS & STAFF TAB */}
          {activeTab === 'LOCATIONS' && (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
                <div className="admin-glass-panel">
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: '#f8fafc', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    📍 Cinema Locations
                  </h3>
                  
                  {userRole === 'ADMIN' && (
                    <form onSubmit={handleAddCinema} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem', padding: '1.5rem', background: 'rgba(0,0,0,0.3)', borderRadius: '16px' }}>
                      <input 
                        className="ux-input"
                        type="text" 
                        value={newCinemaName} 
                        onChange={(e) => setNewCinemaName(e.target.value)} 
                        placeholder="Add New Cinema Branch..." 
                        style={{ flex: 1, minWidth: '250px', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', outline: 'none' }}
                      />
                      <button type="submit" style={{ flex: '1 1 auto', minWidth: '200px', padding: '1rem 2rem', background: '#fbbf24', color: '#000', borderRadius: '12px', fontWeight: 'bold', border: 'none', cursor: 'pointer', transition: 'all 0.2s', opacity: loading ? 0.7 : 1 }} disabled={loading}>
                        {loading ? 'Adding...' : 'Add Branch'}
                      </button>
                    </form>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).length === 0 ? (
                      <div style={{ color: '#64748b', padding: '2rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '16px' }}>No cinemas registered yet.</div>
                    ) : (
                      cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).map(cinema => (
                        <div key={cinema.id} style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {editingCinemaId === cinema.id ? (
                              <div style={{ display: 'flex', gap: '0.5rem', flex: 1, maxWidth: '500px' }}>
                                <input 
                                  type="text" 
                                  value={editingCinemaName} 
                                  onChange={e => setEditingCinemaName(e.target.value)} 
                                  className="ux-input" 
                                  style={{ flex: 1, padding: '0.5rem 1rem', borderRadius: '8px', background: 'rgba(0,0,0,0.4)', color: 'white', border: '1px solid #fbbf24' }} 
                                />
                                <button className="portal-btn portal-btn-success" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => handleRenameCinema(cinema.id)}>Save</button>
                                <button className="portal-btn portal-btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }} onClick={() => setEditingCinemaId(null)}>Cancel</button>
                              </div>
                            ) : (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#f8fafc' }}>{cinema.name}</div>
                                <button 
                                  className="portal-btn portal-btn-secondary" 
                                  style={{ padding: '0.3rem 0.75rem', fontSize: '0.75rem' }} 
                                  onClick={() => { setEditingCinemaId(cinema.id); setEditingCinemaName(cinema.name); }}
                                >
                                  ✏️ Rename
                                </button>
                              </div>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: '0.5rem' }}>
                            <button className="portal-btn portal-btn-secondary" style={{ flex: 1, padding: '0.75rem', fontSize: '0.8rem', background: 'rgba(255,255,255,0.05)' }} onClick={() => handleCopyLink(cinema.id)}>
                              📋 Copy Checkout Link
                            </button>
                            <a className="portal-btn portal-btn-secondary" href={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(typeof window !== 'undefined' ? `${window.location.origin}/?cinemaId=${cinema.id}` : '')}`} target="_blank" rel="noopener noreferrer" style={{ flex: 1, padding: '0.75rem', fontSize: '0.8rem', background: 'rgba(255,255,255,0.05)', textAlign: 'center', textDecoration: 'none' }}>
                              🖨️ Print Desk QR Code
                            </a>
                            {userRole === 'ADMIN' && (
                              <button className="portal-btn portal-btn-danger" style={{ flex: 0.3, padding: '0.75rem', fontSize: '0.8rem', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' }} onClick={() => handleDeleteCinema(cinema.id)}>
                                🗑️ Delete
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
                <div className="admin-glass-panel">
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: '#f8fafc', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    👥 Staff Directory
                  </h3>
                  
                  <form onSubmit={handleAddStaff} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem', padding: '2rem', background: 'rgba(0,0,0,0.3)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div>
                      <p style={{ margin: '0 0 1.5rem 0', color: '#94a3b8', fontSize: '0.95rem', fontWeight: '500' }}>Create a new staff login credential.</p>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        <input 
                          className="ux-input"
                          type="text" 
                          value={newStaff.username} 
                          onChange={(e) => setNewStaff({...newStaff, username: e.target.value})} 
                          placeholder="Username" 
                          style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', outline: 'none' }}
                        />
                        <input 
                          className="ux-input"
                          type="email" 
                          value={newStaff.email} 
                          onChange={(e) => setNewStaff({...newStaff, email: e.target.value})} 
                          placeholder="Email (required for password reset)" 
                          style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', outline: 'none' }}
                        />
                        <input 
                          className="ux-input"
                          type="password" 
                          value={newStaff.password} 
                          onChange={(e) => setNewStaff({...newStaff, password: e.target.value})} 
                          placeholder="Password" 
                          style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', outline: 'none' }}
                        />
                        <select 
                          className="ux-input"
                          value={newStaff.role} 
                          onChange={(e) => setNewStaff({...newStaff, role: e.target.value})}
                          style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', outline: 'none' }}
                        >
                          <option value="CASHIER" style={{ backgroundColor: '#0f172a', color: '#ffffff' }}>🎫 Cashier Account</option>
                          <option value="OWNER" style={{ backgroundColor: '#0f172a', color: '#ffffff' }}>👑 Cinema Owner Account</option>
                          <option value="ADMIN" style={{ backgroundColor: '#0f172a', color: '#ffffff' }}>🔑 Full Administrator Account (Co-Admin)</option>
                        </select>
                        <select 
                          className="ux-input"
                          value={newStaff.cinemaId} 
                          onChange={(e) => setNewStaff({...newStaff, cinemaId: e.target.value})}
                          style={{ width: '100%', padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', outline: 'none' }}
                          disabled={userRole === 'OWNER'}
                        >
                          {cinemas.filter(c => userRole === 'ADMIN' || c.id === userCinemaId).map(c => <option key={c.id} value={c.id} style={{ backgroundColor: '#0f172a', color: '#ffffff' }}>{c.name}</option>)}
                        </select>
                      </div>
                    </div>
                    <button type="submit" style={{ width: '100%', padding: '1rem', background: '#fbbf24', color: '#000', borderRadius: '12px', fontWeight: 'bold', fontSize: '1.05rem', border: 'none', cursor: 'pointer', transition: 'all 0.2s', opacity: (loading || cinemas.length === 0) ? 0.7 : 1 }} disabled={loading || cinemas.length === 0}>
                      {loading ? 'Processing...' : 'Create Staff Account'}
                    </button>
                  </form>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {staff.length === 0 ? (
                      <div style={{ color: '#64748b', padding: '2rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '16px' }}>No staff created yet.</div>
                    ) : (
                      staff.map((member: any) => {
                        let roleBg = 'rgba(16, 185, 129, 0.2)';
                        let roleColor = '#34d399';
                        let roleLabel = '🎫 CASHIER';

                        if (member.role === 'ADMIN') {
                          roleBg = 'rgba(168, 85, 247, 0.2)';
                          roleColor = '#c084fc';
                          roleLabel = '🔑 ADMIN';
                        } else if (member.role === 'OWNER') {
                          roleBg = 'rgba(59, 130, 246, 0.2)';
                          roleColor = '#60a5fa';
                          roleLabel = '👑 OWNER';
                        }

                        return (
                          <div key={member.id} style={{ padding: '1rem 1.5rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontWeight: '600', color: '#f8fafc', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                {member.username} 
                                <span style={{ fontSize: '0.65rem', fontWeight: 'bold', background: roleBg, color: roleColor, padding: '4px 8px', borderRadius: '999px', letterSpacing: '1px' }}>
                                  {roleLabel}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginTop: '0.4rem' }}>📍 {member.cinema?.name || 'All Branches / Global'}</div>
                              {member.email && <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>📧 {member.email}</div>}
                            </div>
                          <div>
                            <button onClick={() => handleDeleteStaff(member.id)} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '1.2rem', opacity: 0.7, transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.opacity = '1'} onMouseLeave={e => e.currentTarget.style.opacity = '0.7'} title="Delete Staff Account">
                              🗑️
                            </button>
                          </div>
                        </div>
                      );
                    })
                    )}
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* CUSTOMER LOOKUP TAB */}
          {activeTab === 'MOVIES' && (
            <div className="animate-fade-in flex-col" style={{ gap: '2rem' }}>
              <div className="admin-glass-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ background: 'rgba(251, 191, 36, 0.2)', padding: '0.75rem', borderRadius: '12px' }}>
                      <span style={{ fontSize: '1.5rem' }}>🎬</span>
                    </div>
                    <div>
                      <h2 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#f8fafc', margin: 0 }}>Movies Playing Now & Greetings</h2>
                      <p style={{ color: '#94a3b8', margin: 0 }}>Set custom welcome messages per movie, or use title <strong>&quot;default&quot;</strong> for all other movies. Variables: <code>{"{{NAME}}"}</code>, <code>{"{{MOVIE}}"}</code>.</p>
                    </div>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setNewMovie({ movieName: 'default', message: 'Welcome to {{MOVIE}}, {{NAME}}! We hope you have a fantastic cinema experience.' })}
                    className="portal-btn portal-btn-secondary"
                    style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                  >
                    ⭐ Set Default Greeting
                  </button>
                </div>

                <form onSubmit={handleSaveMovie} style={{ display: 'grid', gridTemplateColumns: '1fr 2fr auto', gap: '1rem', alignItems: 'end', background: 'rgba(15, 23, 42, 0.6)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  <div className="input-group">
                    <label style={{ color: '#cbd5e1', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>Movie Title</label>
                    <input type="text" placeholder="e.g. Inception or default" value={newMovie.movieName} onChange={e => setNewMovie({...newMovie, movieName: e.target.value})} className="modern-input" required />
                  </div>
                  <div className="input-group">
                    <label style={{ color: '#cbd5e1', fontSize: '0.9rem', marginBottom: '0.5rem', display: 'block' }}>Custom Welcome Message</label>
                    <input type="text" placeholder="e.g. Welcome to {{MOVIE}}, {{NAME}}!" value={newMovie.message} onChange={e => setNewMovie({...newMovie, message: e.target.value})} className="modern-input" required />
                  </div>
                  <button type="submit" disabled={loading} className="portal-btn portal-btn-primary" style={{ padding: '0.85rem 1.5rem', borderRadius: '8px', height: 'fit-content' }}>
                    {loading ? 'Saving...' : 'Save Greeting'}
                  </button>
                </form>

                <div style={{ marginTop: '2rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {movies.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem', background: 'rgba(255,255,255,0.02)', borderRadius: '16px' }}>
                      <p style={{ color: '#94a3b8', margin: 0 }}>No movies added yet. Add your first movie or default greeting above!</p>
                    </div>
                  ) : (
                    movies.map(movie => {
                      const isDefault = movie.movieName.toLowerCase().trim() === 'default';
                      return (
                        <div key={movie.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isDefault ? 'rgba(251, 191, 36, 0.08)' : 'rgba(15, 23, 42, 0.4)', padding: '1.25rem 1.5rem', borderRadius: '12px', border: isDefault ? '1px solid rgba(251, 191, 36, 0.3)' : '1px solid rgba(255,255,255,0.05)' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                              <h4 style={{ color: '#f8fafc', fontSize: '1.1rem', margin: 0, fontWeight: '600' }}>{movie.movieName}</h4>
                              {isDefault && (
                                <span style={{ fontSize: '0.7rem', fontWeight: 'bold', background: '#fbbf24', color: '#000', padding: '2px 8px', borderRadius: '999px', letterSpacing: '1px' }}>
                                  ⭐ DEFAULT FALLBACK GREETING
                                </span>
                              )}
                            </div>
                            <p style={{ color: '#94a3b8', margin: 0, fontSize: '0.9rem' }}>&quot;{movie.message}&quot;</p>
                          </div>
                          <button onClick={() => handleDeleteMovie(movie.id)} className="portal-btn portal-btn-danger" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
                            Delete
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'LOOKUP' && (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
              <div className="admin-glass-panel">
                <h3 style={{ fontSize: '1.2rem', fontWeight: '600', color: '#f8fafc', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  🔍 Users & Customer Lookup
                </h3>
                <p style={{ margin: '0 0 1.5rem 0', color: '#94a3b8', fontSize: '0.95rem' }}>
                  Verify a customer&apos;s digital pass by searching their email, phone number, or Pass ID. Or view recent users below.
                </p>
                
                <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                  <input 
                    className="ux-input"
                    type="text" 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)} 
                    placeholder="Search by email, phone, or Pass ID..." 
                    style={{ flex: 1, padding: '1rem', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', outline: 'none', fontSize: '1rem' }}
                  />
                  <button type="submit" style={{ padding: '1rem 2rem', background: '#fbbf24', color: '#000', borderRadius: '12px', fontWeight: 'bold', fontSize: '1rem', border: 'none', cursor: 'pointer', transition: 'all 0.2s', opacity: searching ? 0.7 : 1 }} disabled={searching}>
                    {searching ? 'Searching...' : 'Search'}
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {searchResults.map((pass: any) => {
                    const isExpired = new Date(pass.expiresAt) < new Date();
                    const isValid = pass.usesLeft > 0 && !isExpired;
                    return (
                      <div key={pass.id} style={{ padding: '1.5rem', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                        <div>
                          <div style={{ fontWeight: '600', color: '#f8fafc', fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.25rem' }}>
                            {pass.name}
                            <span style={{fontSize: '0.7rem', background: isValid ? 'rgba(52, 211, 153, 0.2)' : 'rgba(239, 68, 68, 0.2)', color: isValid ? '#34d399' : '#ef4444', padding: '4px 10px', borderRadius: '999px', letterSpacing: '1px', fontWeight: 'bold'}}>
                              {isValid ? 'ACTIVE' : 'INVALID / EXPIRED'}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.9rem', color: '#cbd5e1', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                            <span>📧 {pass.email || 'N/A'}</span>
                            <span>📱 {pass.phone || 'N/A'}</span>
                          </div>
                          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.75rem', display: 'flex', gap: '1rem' }}>
                            <span><strong>Uses Left:</strong> {pass.usesLeft} / {pass.totalLimit}</span>
                            <span><strong>Expires:</strong> {new Date(pass.expiresAt).toLocaleDateString()}</span>
                            <span><strong>Cinema:</strong> {pass.cinema?.name || 'Global'}</span>
                          </div>
                        </div>
                        <div>
                          <a href={`/p/${pass.id}`} target="_blank" rel="noopener noreferrer" className="portal-btn portal-btn-secondary" style={{ padding: '0.75rem 1.5rem', textDecoration: 'none' }}>
                            Open Digital Card ↗
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === 'SETTINGS' && (
            <div className="animate-fade-in flex-col" style={{ gap: '2rem' }}>
              <div className="admin-glass-panel">
                
                <form onSubmit={handleUpdateSettings}>
                  <div className="admin-settings-grid">
                    
                    {/* General Settings Column */}
                    <div className="flex-col" style={{ gap: '0.5rem' }}>
                      <h4 className="admin-section-title">General & Financial</h4>
                      
                      <div className="admin-form-group">
                        <label className="admin-label">Cinema Name</label>
                        <input type="text" className="admin-input" value={settings.cinemaName} onChange={(e) => setSettings({...settings, cinemaName: e.target.value})} placeholder="e.g. Fusion Cinemas" />
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Pass Price & Currency</label>
                        <div className="flex-center" style={{ gap: '1rem', alignItems: 'stretch' }}>
                          <select className="admin-input" style={{ width: '120px' }} value={settings.currency} onChange={(e) => setSettings({...settings, currency: e.target.value})}>
                            <option value="INR">INR (₹)</option>
                            <option value="USD">USD ($)</option>
                            <option value="EUR">EUR (€)</option>
                          </select>
                          <input type="number" step="0.01" className="admin-input" value={settings.price} onChange={(e) => setSettings({...settings, price: parseFloat(e.target.value)})} />
                        </div>
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Receiving UPI ID / Bank Tag</label>
                        <input type="text" className="admin-input" value={settings.upiId} onChange={(e) => setSettings({...settings, upiId: e.target.value})} placeholder="e.g. yourupi@bank" />
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>Used to generate the auto-pay QR code on checkout.</p>
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Pass Validity (Days)</label>
                        <input type="number" className="admin-input" value={settings.passValidityDays} onChange={(e) => setSettings({...settings, passValidityDays: parseInt(e.target.value, 10)})} min="1" />
                        <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>Number of days a pass is valid from creation/renewal.</p>
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Physical Address</label>
                        <textarea className="admin-input admin-textarea" value={settings.address} onChange={(e) => setSettings({...settings, address: e.target.value})} placeholder="Full address..." />
                      </div>
                      
                      <div className="admin-form-group">
                        <label className="admin-label">Google Maps Location URL</label>
                        <input type="url" className="admin-input" value={settings.googleMapsUrl} onChange={(e) => setSettings({...settings, googleMapsUrl: e.target.value})} placeholder="https://maps.google.com/..." />
                      </div>

                    </div>

                    {/* Branding Settings Column */}
                    <div className="flex-col" style={{ gap: '0.5rem' }}>
                      <h4 className="admin-section-title">Brand & Aesthetics</h4>

                      <div className="admin-form-group">
                        <label className="admin-label">Brand Accent Color</label>
                        <div className="flex-center" style={{ gap: '1rem' }}>
                          <div style={{ padding: '0.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifySelf: 'center' }}>
                            <input type="color" value={settings.themeColor} onChange={(e) => setSettings({...settings, themeColor: e.target.value})} style={{ width: '35px', height: '35px', cursor: 'pointer', padding: '0', border: 'none', background: 'transparent' }} />
                          </div>
                          <input type="text" className="admin-input" style={{ fontFamily: 'monospace' }} value={settings.themeColor} onChange={(e) => setSettings({...settings, themeColor: e.target.value})} />
                        </div>
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Checkout Theme Style</label>
                        <select className="admin-input" value={settings.themeStyle} onChange={(e) => setSettings({...settings, themeStyle: e.target.value})}>
                          <option value="DARK">Premium Dark (Recommended)</option>
                          <option value="LIGHT">Clean Light Mode</option>
                        </select>
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Custom Logo Image URL</label>
                        <input type="text" className="admin-input" value={settings.customLogoUrl} onChange={(e) => setSettings({...settings, customLogoUrl: e.target.value})} placeholder="https://..." />
                        {settings.customLogoUrl && (
                          <div className="admin-image-preview">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={settings.customLogoUrl} alt="Logo Preview" style={{ height: '40px', objectFit: 'contain' }} />
                          </div>
                        )}
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Custom Header Banner URL</label>
                        <input type="text" className="admin-input" value={settings.customBannerUrl} onChange={(e) => setSettings({...settings, customBannerUrl: e.target.value})} placeholder="https://..." />
                      </div>

                      <h4 className="admin-section-title" style={{ marginTop: '1rem' }}>Contact Info</h4>

                      <div className="admin-form-group">
                        <label className="admin-label">WhatsApp Support Number</label>
                        <input type="text" className="admin-input" value={settings.whatsappNumber} onChange={(e) => setSettings({...settings, whatsappNumber: e.target.value})} placeholder="+91..." />
                      </div>
                      
                      <div className="admin-form-group">
                        <label className="admin-label">Primary Support Email</label>
                        <input type="email" className="admin-input" value={settings.supportEmail} onChange={(e) => setSettings({...settings, supportEmail: e.target.value})} placeholder="support@fusioncinemas.com" />
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Secondary Support Email (Optional)</label>
                        <input type="email" className="admin-input" value={settings.supportEmail2} onChange={(e) => setSettings({...settings, supportEmail2: e.target.value})} placeholder="info@fusioncinemas.com" />
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Primary Support Phone</label>
                        <input type="text" className="admin-input" value={settings.supportPhone} onChange={(e) => setSettings({...settings, supportPhone: e.target.value})} placeholder="+91 9876543210" />
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Secondary Support Phone (Optional)</label>
                        <input type="text" className="admin-input" value={settings.supportPhone2} onChange={(e) => setSettings({...settings, supportPhone2: e.target.value})} placeholder="+91 9876543211" />
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Support Message</label>
                        <textarea className="admin-input admin-textarea" value={settings.supportMessage} onChange={(e) => setSettings({...settings, supportMessage: e.target.value})} placeholder="We're here to help..." />
                      </div>

                      <div className="admin-form-group">
                        <label className="admin-label">Support Address</label>
                        <textarea className="admin-input admin-textarea" value={settings.supportAddress} onChange={(e) => setSettings({...settings, supportAddress: e.target.value})} placeholder="HQ Address..." />
                      </div>

                    </div>
                  </div>

                  {/* DISASTER BACKUP & RECOVERY PANEL */}
                  <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                      <div style={{ background: 'rgba(251, 191, 36, 0.2)', padding: '0.75rem', borderRadius: '12px' }}>
                        <span style={{ fontSize: '1.5rem' }}>🛡️</span>
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1.4rem', fontWeight: '700', color: '#f8fafc', margin: 0 }}>Disaster Backup & System Recovery</h3>
                        <p style={{ color: '#94a3b8', margin: '4px 0 0 0', fontSize: '0.9rem' }}>Generates a 100% full snapshot package of all customer passes, scan logs, transaction ledgers, staff accounts, and settings.</p>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', background: 'rgba(0,0,0,0.3)', padding: '1.5rem', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <a 
                        href="/api/admin/backup" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="portal-btn portal-btn-primary" 
                        style={{ padding: '0.85rem 1.5rem', fontSize: '0.9rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                      >
                        📥 Download Instant Backup (.json)
                      </a>

                      <button 
                        type="button" 
                        onClick={async () => {
                          setLoading(true);
                          setSuccess('');
                          setError('');
                          try {
                            const res = await fetch('/api/admin/backup?send_email=true');
                            const data = await res.json();
                            if (res.ok) {
                              setSuccess(data.message || 'Disaster backup snapshot successfully emailed!');
                            } else {
                              setError(data.error || 'Failed to email disaster backup.');
                            }
                          } catch (err: any) {
                            setError('Connection error while sending backup email.');
                          }
                          setLoading(false);
                        }}
                        className="portal-btn portal-btn-secondary" 
                        style={{ padding: '0.85rem 1.5rem', fontSize: '0.9rem', background: 'rgba(251, 191, 36, 0.15)', color: '#fbbf24', border: '1px solid rgba(251, 191, 36, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                      >
                        📧 Send Backup Snapshot to My Email
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" style={{ padding: '1rem 3rem', background: '#fbbf24', color: '#000', borderRadius: '12px', fontWeight: 'bold', fontSize: '1.1rem', border: 'none', cursor: 'pointer', boxShadow: '0 4px 20px rgba(251, 191, 36, 0.4)', transition: 'all 0.2s', opacity: loading ? 0.7 : 1 }} disabled={loading}>
                      {loading ? 'Saving Configuration...' : 'Save All Settings'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Toast Notifications */}
      {(success || error) && (
        <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', zIndex: 9999, padding: '1rem 1.5rem', borderRadius: '12px', background: success ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)', color: '#fff', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.2)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', gap: '0.75rem', animation: 'slideInRight 0.3s ease-out' }}>
          {success ? '✅' : '❌'} <span style={{ fontWeight: '600' }}>{success || error}</span>
        </div>
      )}
    </div>
  );
}
