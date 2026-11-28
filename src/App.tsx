import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Search,
  Table2,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  isVerifiedAdminUser,
  OperationType,
  signInAdminWithGoogle,
  signOutAdmin,
} from './lib/firebase';
import {
  HERO_OFFICE_IMAGE,
  SEED_FABRICS,
  SEED_PORTFOLIO_ITEMS,
  SEED_PRODUCTS,
} from './data/seedData';
import {
  FABRIC_CATEGORIES,
  PRODUCT_CATEGORIES,
  type FabricItem,
  type PortfolioItem,
  type ProductItem,
} from './types/catalog';
import { createDocumentId, formatIDR } from './lib/imageUtils';
import { FabricSwatchVisual, SafeImage } from './components/ArchitecturalVisuals';
import { ProductFormModal, type ProductFormValues } from './components/ProductFormModal';
import { FabricFormModal, type FabricFormValues } from './components/FabricFormModal';
import { PortfolioPhotoModal, type PortfolioFormValues } from './components/PortfolioPhotoModal';
import { ProductDetailView } from './components/ProductDetailView';
import { FabricDetailDrawer } from './components/FabricDetailDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type ActiveSection = 'katalog' | 'fabric' | 'portofolio' | 'tentang';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [dbProducts, setDbProducts] = useState<ProductItem[]>([]);
  const [dbFabrics, setDbFabrics] = useState<FabricItem[]>([]);
  const [dbPortfolio, setDbPortfolio] = useState<PortfolioItem[]>([]);
  const [dataLoaded, setDataLoaded] = useState({ products: false, fabrics: false, portfolio: false });
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<ActiveSection>('katalog');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedFabric, setSelectedFabric] = useState<FabricItem | null>(null);

  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('Semua');
  const [productSearch, setProductSearch] = useState('');
  const [fabricCategoryFilter, setFabricCategoryFilter] = useState<string>('Semua');
  const [fabricViewMode, setFabricViewMode] = useState<'cards' | 'table'>('cards');
  const [portfolioProductFilter, setPortfolioProductFilter] = useState<string>('Semua');
  const [portfolioLightboxIdx, setPortfolioLightboxIdx] = useState<number | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [fabricModalOpen, setFabricModalOpen] = useState(false);
  const [editingFabric, setEditingFabric] = useState<FabricItem | null>(null);
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [portfolioDefaultProductId, setPortfolioDefaultProductId] = useState<string | undefined>(
    undefined
  );

  const seedingRef = useRef(false);
  const isAdmin = isVerifiedAdminUser(user);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady) return;

    const productsQuery = isAdmin
      ? collection(db, 'products')
      : query(collection(db, 'products'), where('published', '==', true));

    const fabricsQuery = isAdmin
      ? collection(db, 'fabrics')
      : query(collection(db, 'fabrics'), where('published', '==', true));

    const portfolioQuery = isAdmin
      ? collection(db, 'portfolioItems')
      : query(collection(db, 'portfolioItems'), where('published', '==', true));

    const unsubProducts = onSnapshot(
      productsQuery,
      (snapshot) => {
        const items: ProductItem[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<ProductItem, 'id'>),
        }));
        setDbProducts(items);
        setDataLoaded((prev) => ({ ...prev, products: true }));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'products');
      }
    );

    const unsubFabrics = onSnapshot(
      fabricsQuery,
      (snapshot) => {
        const items: FabricItem[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<FabricItem, 'id'>),
        }));
        setDbFabrics(items);
        setDataLoaded((prev) => ({ ...prev, fabrics: true }));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'fabrics');
      }
    );

    const unsubPortfolio = onSnapshot(
      portfolioQuery,
      (snapshot) => {
        const items: PortfolioItem[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<PortfolioItem, 'id'>),
        }));
        setDbPortfolio(items);
        setDataLoaded((prev) => ({ ...prev, portfolio: true }));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'portfolioItems');
      }
    );

    return () => {
      unsubProducts();
      unsubFabrics();
      unsubPortfolio();
    };
  }, [authReady, isAdmin]);

  useEffect(() => {
    if (
      !authReady ||
      !isAdmin ||
      !user ||
      !dataLoaded.products ||
      !dataLoaded.fabrics ||
      !dataLoaded.portfolio ||
      seedingRef.current
    ) {
      return;
    }

    const needsSeed = dbProducts.length === 0 && dbFabrics.length === 0;
    if (!needsSeed) return;

    seedingRef.current = true;

    const seedInitialCatalog = async () => {
      try {
        const batch = writeBatch(db);
        for (const prod of SEED_PRODUCTS) {
          const { id, ...rest } = prod;
          batch.set(doc(db, 'products', id), {
            ...rest,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const fab of SEED_FABRICS) {
          const { id, ...rest } = fab;
          batch.set(doc(db, 'fabrics', id), {
            ...rest,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const pf of SEED_PORTFOLIO_ITEMS) {
          const { id, ...rest } = pf;
          batch.set(doc(db, 'portfolioItems', id), {
            ...rest,
            ownerId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        setSyncMessage('Katalog awal Harmony Interior berhasil disinkronkan ke cloud.');
        setTimeout(() => setSyncMessage(null), 4000);
      } catch (error) {
        seedingRef.current = false;
        handleFirestoreError(error, OperationType.WRITE, 'products');
      }
    };

    void seedInitialCatalog();
  }, [authReady, isAdmin, user, dataLoaded, dbProducts.length, dbFabrics.length]);

  const isUsingSeedFallback =
    dataLoaded.products && dataLoaded.fabrics && dbProducts.length === 0 && dbFabrics.length === 0;

  const products: ProductItem[] = useMemo(() => {
    if (!isUsingSeedFallback) return dbProducts;
    return SEED_PRODUCTS.map((p) => ({ ...p, ownerId: 'seed' }));
  }, [isUsingSeedFallback, dbProducts]);

  const fabrics: FabricItem[] = useMemo(() => {
    if (!isUsingSeedFallback) return dbFabrics;
    return SEED_FABRICS.map((f) => ({ ...f, ownerId: 'seed' }));
  }, [isUsingSeedFallback, dbFabrics]);

  const portfolioItems: PortfolioItem[] = useMemo(() => {
    if (!isUsingSeedFallback) return dbPortfolio;
    return SEED_PORTFOLIO_ITEMS.map((pf) => ({ ...pf, ownerId: 'seed' }));
  }, [isUsingSeedFallback, dbPortfolio]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) || null,
    [products, selectedProductId]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = productCategoryFilter === 'Semua' || p.category === productCategoryFilter;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [products, productCategoryFilter, productSearch]);

  const filteredFabrics = useMemo(() => {
    return fabrics.filter(
      (f) => fabricCategoryFilter === 'Semua' || f.category === fabricCategoryFilter
    );
  }, [fabrics, fabricCategoryFilter]);

  const filteredPortfolio = useMemo(() => {
    return portfolioItems.filter(
      (item) => portfolioProductFilter === 'Semua' || item.productId === portfolioProductFilter
    );
  }, [portfolioItems, portfolioProductFilter]);

  const portfolioCountByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of portfolioItems) {
      map[item.productId] = (map[item.productId] || 0) + 1;
    }
    return map;
  }, [portfolioItems]);

  const productNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of products) {
      map[p.id] = p.name;
    }
    return map;
  }, [products]);

  const handleAdminSignIn = async () => {
    try {
      const signedUser = await signInAdminWithGoogle();
      if (!isVerifiedAdminUser(signedUser)) {
        setSyncMessage(
          `Masuk sebagai ${signedUser.email ?? 'pengguna'}. Hak edit hanya tersedia untuk akun admin terdaftar.`
        );
        setTimeout(() => setSyncMessage(null), 5000);
      } else {
        setSyncMessage('Masuk sebagai Admin Harmony Interior.');
        setTimeout(() => setSyncMessage(null), 3500);
      }
    } catch (err) {
      console.error('Sign in cancelled or failed:', err);
    }
  };

  const handleAdminSignOut = async () => {
    await signOutAdmin();
    setSyncMessage('Berhasil keluar dari sesi Admin.');
    setTimeout(() => setSyncMessage(null), 3000);
  };

  const handleSaveProduct = async (values: ProductFormValues) => {
    if (!user || !isAdmin) return;

    const {
      initialPortfolioTitle,
      initialPortfolioClient,
      initialPortfolioLocation,
      initialPortfolioImageUrl,
      ...productFields
    } = values;

    if (editingProduct) {
      const path = `products/${editingProduct.id}`;
      try {
        await updateDoc(doc(db, 'products', editingProduct.id), {
          ...productFields,
          updatedAt: serverTimestamp(),
        });
        setSyncMessage(`Produk "${productFields.name}" berhasil diperbarui.`);
        setTimeout(() => setSyncMessage(null), 3500);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
      return;
    }

    const newProductId = createDocumentId('prod', productFields.name);
    const hasInitialPortfolio = Boolean(initialPortfolioTitle && initialPortfolioImageUrl);

    try {
      if (hasInitialPortfolio && initialPortfolioTitle && initialPortfolioImageUrl) {
        const batch = writeBatch(db);
        batch.set(doc(db, 'products', newProductId), {
          ...productFields,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        const newPhotoId = createDocumentId('pf', initialPortfolioTitle);
        batch.set(doc(db, 'portfolioItems', newPhotoId), {
          productId: newProductId,
          title: initialPortfolioTitle,
          clientName: initialPortfolioClient || '',
          location: initialPortfolioLocation || '',
          caption: '',
          fabricUsed: productFields.compatibleFabricTypes[0] || '',
          year: String(new Date().getFullYear()),
          imageUrl: initialPortfolioImageUrl,
          published: productFields.published,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
      } else {
        await setDoc(doc(db, 'products', newProductId), {
          ...productFields,
          ownerId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setSyncMessage(`Produk "${productFields.name}" berhasil ditambahkan ke katalog.`);
      setTimeout(() => setSyncMessage(null), 3500);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `products/${newProductId}`);
    }
  };

  const handleDeleteProduct = async (product: ProductItem) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'products', product.id));
      const linkedPhotos = dbPortfolio.filter((item) => item.productId === product.id);
      for (const photo of linkedPhotos) {
        await deleteDoc(doc(db, 'portfolioItems', photo.id));
      }
      setSelectedProductId(null);
      setSyncMessage(`Produk "${product.name}" telah dihapus.`);
      setTimeout(() => setSyncMessage(null), 3500);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${product.id}`);
    }
  };

  const handleSaveFabric = async (values: FabricFormValues) => {
    if (!user || !isAdmin) return;

    if (editingFabric) {
      const path = `fabrics/${editingFabric.id}`;
      try {
        await updateDoc(doc(db, 'fabrics', editingFabric.id), {
          ...values,
          updatedAt: serverTimestamp(),
        });
        setSelectedFabric((prev) =>
          prev && prev.id === editingFabric.id ? { ...prev, ...values } : prev
        );
        setSyncMessage(`Fabric "${values.name}" berhasil diperbarui.`);
        setTimeout(() => setSyncMessage(null), 3500);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
      return;
    }

    const newFabricId = createDocumentId('fab', values.name);
    try {
      await setDoc(doc(db, 'fabrics', newFabricId), {
        ...values,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSyncMessage(`Fabric "${values.name}" berhasil ditambahkan.`);
      setTimeout(() => setSyncMessage(null), 3500);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `fabrics/${newFabricId}`);
    }
  };

  const handleDeleteFabric = async (fabric: FabricItem) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'fabrics', fabric.id));
      setSelectedFabric(null);
      setSyncMessage(`Fabric "${fabric.name}" telah dihapus.`);
      setTimeout(() => setSyncMessage(null), 3500);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `fabrics/${fabric.id}`);
    }
  };

  const handleSavePortfolioPhoto = async (values: PortfolioFormValues) => {
    if (!user || !isAdmin) return;
    const newPhotoId = createDocumentId('pf', values.title);
    try {
      await setDoc(doc(db, 'portfolioItems', newPhotoId), {
        ...values,
        ownerId: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSyncMessage(`Foto portofolio "${values.title}" berhasil ditambahkan.`);
      setTimeout(() => setSyncMessage(null), 3500);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `portfolioItems/${newPhotoId}`);
    }
  };

  const handleDeletePortfolioPhoto = async (photo: PortfolioItem) => {
    if (!user || !isAdmin) return;
    try {
      await deleteDoc(doc(db, 'portfolioItems', photo.id));
      setSyncMessage(`Foto portofolio "${photo.title}" telah dihapus.`);
      setTimeout(() => setSyncMessage(null), 3500);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `portfolioItems/${photo.id}`);
    }
  };

  const navigateToSection = (section: ActiveSection) => {
    setSelectedProductId(null);
    setActiveSection(section);
    setMobileMenuOpen(false);
    const el = document.getElementById(section);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activePortfolioLightbox =
    portfolioLightboxIdx !== null && filteredPortfolio[portfolioLightboxIdx]
      ? filteredPortfolio[portfolioLightboxIdx]
      : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF9] text-[#181A1B]">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAFAF9]/95 backdrop-blur-sm border-b border-[#E4E6E3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setSelectedProductId(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-2xl font-semibold tracking-tight text-[#181A1B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Harmony Interior
          </button>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52585C]"
            aria-label="Navigasi utama"
          >
            {(
              [
                { id: 'katalog', label: 'Katalog Produk' },
                { id: 'fabric', label: 'Bahan & Fabric' },
                { id: 'portofolio', label: 'Portofolio' },
                { id: 'tentang', label: 'Tentang Kami' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToSection(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                  !selectedProduct && activeSection === item.id
                    ? 'text-[#181A1B] border-[#1B3B36]'
                    : 'border-transparent hover:text-[#181A1B]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => void handleAdminSignOut()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#181A1B] border border-[#D4D7D2] bg-white hover:bg-[#F3F4F2] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Keluar Admin
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleAdminSignIn()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                Masuk Admin
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-2 text-[#181A1B] rounded-md hover:bg-[#F3F4F2] cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E4E6E3] bg-white px-4 py-4 space-y-2">
            {(
              [
                { id: 'katalog', label: 'Katalog Produk' },
                { id: 'fabric', label: 'Bahan & Fabric' },
                { id: 'portofolio', label: 'Portofolio' },
                { id: 'tentang', label: 'Tentang Kami' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToSection(item.id)}
                className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#181A1B] hover:bg-[#F3F4F2] rounded-md cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-[#E4E6E3]">
              <PWAInstallButton />
            </div>
          </div>
        )}
      </header>

      {syncMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 max-w-sm bg-[#181A1B] text-white text-xs font-medium px-4 py-3 rounded-md shadow-lg border border-white/10"
        >
          {syncMessage}
        </div>
      )}

      <main className="flex-1">
        {selectedProduct ? (
          <ProductDetailView
            product={selectedProduct}
            portfolioItems={portfolioItems.filter((item) => item.productId === selectedProduct.id)}
            compatibleFabrics={fabrics.filter(
              (f) =>
                selectedProduct.compatibleFabricTypes.includes(f.category) ||
                f.compatibleProducts.includes(selectedProduct.name)
            )}
            isAdmin={isAdmin}
            onBack={() => setSelectedProductId(null)}
            onEditProduct={(prod) => {
              setEditingProduct(prod);
              setProductModalOpen(true);
            }}
            onDeleteProduct={(prod) => void handleDeleteProduct(prod)}
            onAddPortfolioPhoto={(prodId) => {
              setPortfolioDefaultProductId(prodId);
              setPortfolioModalOpen(true);
            }}
            onDeletePortfolioPhoto={(photo) => void handleDeletePortfolioPhoto(photo)}
            onSelectFabric={(fab) => setSelectedFabric(fab)}
          />
        ) : (
          <>
            {/* Section 1: Architectural Storefront Hero */}
            <section className="border-b border-[#E4E6E3] bg-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
                    <div className="text-xs text-[#52585C]">
                      <span>Spesialis Tirai &amp; Window Blinds Perkantoran</span>
                      <span className="mx-2" aria-hidden="true">·</span>
                      <span>Jakarta &amp; Nasional</span>
                    </div>

                    <h1
                      className="font-display font-semibold text-[#181A1B] leading-[1.08] tracking-tight text-balance"
                      style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
                    >
                      Kendali Cahaya Arsitektural untuk Ruang Kerja Modern
                    </h1>

                    <p className="text-sm sm:text-base text-[#52585C] leading-relaxed max-w-lg">
                      Harmony Interior menghadirkan koleksi Roller Blinds, Vertical Blinds, Horizontal Blinds, Wooden Blinds, Kasa Nyamuk Magnetic, Wallpaper, hingga Sticker Kaca dengan kurasi bahan Dim Out, Semi Blackout, Blackout, dan Solar Screen berstandar komersial.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => navigateToSection('katalog')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Jelajahi Katalog
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <PWAInstallButton />
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full min-h-[280px] rounded-lg overflow-hidden bg-[#ECEEEB] border border-[#E4E6E3]">
                      <SafeImage
                        src={HERO_OFFICE_IMAGE}
                        alt="Pemasangan Motorized Roller Blinds Harmony Interior di ruang boardroom perkantoran"
                        fallbackVariant="roller"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-5 text-white">
                        <div className="text-xs text-white/80">
                          <span>Portofolio Pilihan</span>
                          <span className="mx-2" aria-hidden="true">·</span>
                          <span>SCBD, Jakarta Selatan</span>
                        </div>
                        <p className="mt-1 text-sm font-medium">
                          Executive Boardroom — Motorized Roller Blinds Solar Screen 3%
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Full-width 4-column summary strip below hero split */}
                <div className="mt-10 pt-8 border-t border-[#E4E6E3] grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div>
                    <div className="font-mono text-2xl font-medium text-[#181A1B] tabular-nums">
                      {products.length}
                    </div>
                    <div className="mt-1 text-xs text-[#52585C]">Lini Produk Interior Kantor</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-medium text-[#181A1B] tabular-nums">
                      {fabrics.length}
                    </div>
                    <div className="mt-1 text-xs text-[#52585C]">Seri Fabric &amp; Spesifikasi Teknis</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-medium text-[#181A1B] tabular-nums">
                      {portfolioItems.length}
                    </div>
                    <div className="mt-1 text-xs text-[#52585C]">Dokumentasi Portofolio Proyek</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-medium text-[#181A1B] tabular-nums">
                      3–5 Hari
                    </div>
                    <div className="mt-1 text-xs text-[#52585C]">Estimasi Produksi &amp; Instalasi</div>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Katalog Produk */}
            <section id="katalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181A1B] text-balance">
                    Katalog Produk
                  </h2>
                  <p className="mt-1.5 text-sm text-[#52585C] max-w-2xl">
                    Pilih produk untuk melihat deskripsi lengkap, kompatibilitas bahan, serta galeri foto portofolio hasil pemasangan pada tiap kategori.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setProductModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Tambah Produk
                </button>
              </div>

              <div className="mt-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-1 p-1 bg-[#F0F1EE] rounded-lg overflow-x-auto">
                  {(['Semua', ...PRODUCT_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProductCategoryFilter(cat)}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        productCategoryFilter === cat
                          ? 'bg-white text-[#181A1B] shadow-sm'
                          : 'text-[#52585C] hover:text-[#181A1B]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative w-full lg:w-72">
                  <Search
                    className="w-4 h-4 text-[#6B7175] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Cari Roller, Vertical, Wallpaper..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#D4D7D2] rounded-md focus:outline-none focus:border-[#1B3B36]"
                  />
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="mt-8 py-14 px-6 text-center bg-white border border-[#E4E6E3] rounded-lg">
                  <p className="text-sm font-medium text-[#181A1B]">
                    Tidak ada produk yang cocok dengan filter pencarian.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setProductCategoryFilter('Semua');
                      setProductSearch('');
                    }}
                    className="mt-3 text-xs font-medium text-[#1B3B36] hover:underline cursor-pointer"
                  >
                    Tampilkan semua produk
                  </button>
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {filteredProducts.map((product) => {
                    const photoCount = portfolioCountByProduct[product.id] || 0;
                    return (
                      <article
                        key={product.id}
                        className="group bg-white border border-[#E4E6E3] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#C7CBC4]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProductId(product.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="block w-full aspect-[4/3] overflow-hidden bg-[#ECEEEB] cursor-pointer text-left"
                        >
                          <SafeImage
                            src={product.imageUrl}
                            alt={product.name}
                            fallbackVariant={product.visualVariant}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>

                        <div className="p-5 flex-1 flex flex-col">
                          <div className="flex items-center gap-2 text-xs text-[#52585C]">
                            <span>{product.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{photoCount} Foto Portofolio</span>
                          </div>

                          <h3 className="mt-1.5 text-lg font-semibold text-[#181A1B]">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProductId(product.id);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="text-left hover:text-[#1B3B36] transition-colors cursor-pointer"
                            >
                              {product.name}
                            </button>
                          </h3>

                          <p className="mt-2 text-xs text-[#52585C] leading-relaxed line-clamp-2 flex-1">
                            {product.shortDescription}
                          </p>

                          <div className="mt-4 pt-4 border-t border-[#F0F1EE] flex items-center justify-between gap-3">
                            <div>
                              <span className="block text-[11px] text-[#6B7175]">Mulai dari</span>
                              <span className="font-mono text-sm font-medium text-[#181A1B] tabular-nums">
                                {formatIDR(product.priceFrom)}
                              </span>
                              <span className="text-xs text-[#6B7175]">/{product.unit}</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setSelectedProductId(product.id);
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B3B36] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Detail &amp; Galeri
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 3: Katalog Bahan / Fabric & Spesifikasi Teknis */}
            <section id="fabric" className="border-y border-[#E4E6E3] bg-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181A1B] text-balance">
                      Katalog Bahan &amp; Spesifikasi Fabric
                    </h2>
                    <p className="mt-1.5 text-sm text-[#52585C] max-w-2xl">
                      Bandingkan performa pencahayaan, komposisi material, ketebalan, openness factor, dan harga per meter persegi dari Dim Out, Semi Blackout, Blackout, hingga Solar Screen.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingFabric(null);
                      setFabricModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-[#1B3B36] hover:bg-[#244E47] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Tambah Fabric
                  </button>
                </div>

                <div className="mt-7 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex items-center gap-1 p-1 bg-[#F0F1EE] rounded-lg overflow-x-auto">
                    {(['Semua', ...FABRIC_CATEGORIES] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setFabricCategoryFilter(cat)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          fabricCategoryFilter === cat
                            ? 'bg-white text-[#181A1B] shadow-sm'
                            : 'text-[#52585C] hover:text-[#181A1B]'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center gap-1 p-1 bg-[#F0F1EE] rounded-lg self-start lg:self-auto">
                    <button
                      type="button"
                      onClick={() => setFabricViewMode('cards')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        fabricViewMode === 'cards'
                          ? 'bg-white text-[#181A1B] shadow-sm'
                          : 'text-[#52585C] hover:text-[#181A1B]'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      Kartu Swatch
                    </button>
                    <button
                      type="button"
                      onClick={() => setFabricViewMode('table')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        fabricViewMode === 'table'
                          ? 'bg-white text-[#181A1B] shadow-sm'
                          : 'text-[#52585C] hover:text-[#181A1B]'
                      }`}
                    >
                      <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Tabel Spesifikasi
                    </button>
                  </div>
                </div>

                {filteredFabrics.length === 0 ? (
                  <div className="mt-8 py-12 px-6 text-center bg-[#FAFAF9] border border-[#E4E6E3] rounded-lg">
                    <p className="text-sm font-medium text-[#181A1B]">
                      Belum ada seri bahan pada kategori ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFabric(null);
                        setFabricModalOpen(true);
                      }}
                      className="mt-3 text-xs font-medium text-[#1B3B36] hover:underline cursor-pointer"
                    >
                      Tambahkan fabric baru sekarang
                    </button>
                  </div>
                ) : fabricViewMode === 'cards' ? (
                  <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {filteredFabrics.map((fabric) => (
                      <article
                        key={fabric.id}
                        className="group bg-[#FAFAF9] border border-[#E4E6E3] rounded-lg overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1B3B36]"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedFabric(fabric)}
                          className="block w-full text-left cursor-pointer"
                        >
                          <FabricSwatchVisual
                            color={fabric.swatchColor}
                            pattern={fabric.weavePattern}
                            imageUrl={fabric.imageUrl}
                            name={fabric.name}
                            code={fabric.code}
                            className="h-32"
                          />
                        </button>

                        <div className="p-4 flex-1 flex flex-col">
                          <div className="flex items-center justify-between gap-2 text-xs text-[#52585C]">
                            <span>{fabric.category}</span>
                            <span className="font-mono text-[11px]">{fabric.code}</span>
                          </div>

                          <h3 className="mt-1.5 text-sm font-semibold text-[#181A1B]">
                            <button
                              type="button"
                              onClick={() => setSelectedFabric(fabric)}
                              className="text-left hover:text-[#1B3B36] transition-colors cursor-pointer"
                            >
                              {fabric.name}
                            </button>
                          </h3>

                          <p className="mt-1.5 text-xs text-[#52585C] leading-relaxed line-clamp-2 flex-1">
                            {fabric.description}
                          </p>

                          <dl className="mt-3.5 pt-3 border-t border-[#E4E6E3] space-y-1 text-[11px]">
                            <div className="flex justify-between gap-2">
                              <dt className="text-[#6B7175]">Blokir Cahaya</dt>
                              <dd className="font-mono text-[#181A1B] tabular-nums">
                                {fabric.specs.lightBlockage}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-2">
                              <dt className="text-[#6B7175]">Ketebalan / Berat</dt>
                              <dd className="font-mono text-[#181A1B] tabular-nums">
                                {fabric.specs.thickness} · {fabric.specs.weight}
                              </dd>
                            </div>
                          </dl>

                          <div className="mt-3.5 pt-3 border-t border-[#E4E6E3] flex items-baseline justify-between gap-2">
                            <span className="font-mono text-sm font-medium text-[#1B3B36] tabular-nums">
                              {formatIDR(fabric.pricePerSqm)}
                              <span className="text-[11px] font-sans text-[#6B7175]">/{fabric.unit}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedFabric(fabric)}
                              className="text-xs font-medium text-[#181A1B] hover:text-[#1B3B36] hover:underline cursor-pointer"
                            >
                              Spesifikasi
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="mt-8 overflow-x-auto border border-[#E4E6E3] rounded-lg">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F3F4F2] border-b border-[#E4E6E3] text-xs font-semibold text-[#323638]">
                          <th className="py-3 px-4">Kode</th>
                          <th className="py-3 px-4">Nama Bahan</th>
                          <th className="py-3 px-4">Kategori</th>
                          <th className="py-3 px-4">Blokir Cahaya</th>
                          <th className="py-3 px-4">Openness</th>
                          <th className="py-3 px-4">Ketebalan</th>
                          <th className="py-3 px-4">Berat</th>
                          <th className="py-3 px-4 text-right">Harga</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEEEB] text-xs bg-white">
                        {filteredFabrics.map((fabric) => (
                          <tr
                            key={fabric.id}
                            onClick={() => setSelectedFabric(fabric)}
                            className="hover:bg-[#FAFAF9] transition-colors cursor-pointer"
                          >
                            <td className="py-3.5 px-4 font-mono text-[#52585C] whitespace-nowrap">
                              <span className="inline-flex items-center gap-2">
                                <span
                                  className="w-3.5 h-3.5 rounded-xs border border-black/15 shrink-0"
                                  style={{ backgroundColor: fabric.swatchColor }}
                                />
                                {fabric.code}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-medium text-[#181A1B]">{fabric.name}</td>
                            <td className="py-3.5 px-4 text-[#52585C] whitespace-nowrap">
                              {fabric.category}
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums text-[#181A1B] whitespace-nowrap">
                              {fabric.specs.lightBlockage}
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums text-[#52585C] whitespace-nowrap">
                              {fabric.specs.opennessFactor}
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums text-[#52585C] whitespace-nowrap">
                              {fabric.specs.thickness}
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums text-[#52585C] whitespace-nowrap">
                              {fabric.specs.weight}
                            </td>
                            <td className="py-3.5 px-4 font-mono tabular-nums font-medium text-[#1B3B36] text-right whitespace-nowrap">
                              {formatIDR(fabric.pricePerSqm)}/{fabric.unit}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>

            {/* Section 4: Galeri Portofolio Proyek */}
            <section id="portofolio" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181A1B] text-balance">
                    Portofolio Pemasangan Kantor
                  </h2>
                  <p className="mt-1.5 text-sm text-[#52585C] max-w-2xl">
                    Galeri instalasi tirai, blinds, wallpaper, dan sticker kaca Harmony Interior di berbagai gedung perkantoran.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPortfolioDefaultProductId(
                      portfolioProductFilter !== 'Semua' ? portfolioProductFilter : products[0]?.id
                    );
                    setPortfolioModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#181A1B] border border-[#D4D7D2] bg-white hover:bg-[#F3F4F2] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4" aria-hidden="true" />
                  Tambah Foto Portofolio
                </button>
              </div>

              <div className="mt-7 flex items-center gap-1 p-1 bg-[#F0F1EE] rounded-lg overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setPortfolioProductFilter('Semua')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    portfolioProductFilter === 'Semua'
                      ? 'bg-white text-[#181A1B] shadow-sm'
                      : 'text-[#52585C] hover:text-[#181A1B]'
                  }`}
                >
                  Semua Produk
                </button>
                {products.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => setPortfolioProductFilter(prod.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      portfolioProductFilter === prod.id
                        ? 'bg-white text-[#181A1B] shadow-sm'
                        : 'text-[#52585C] hover:text-[#181A1B]'
                    }`}
                  >
                    {prod.name}
                  </button>
                ))}
              </div>

              {filteredPortfolio.length === 0 ? (
                <div className="mt-8 py-12 px-6 text-center bg-white border border-[#E4E6E3] rounded-lg">
                  <p className="text-sm font-medium text-[#181A1B]">
                    Belum ada foto portofolio untuk produk ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPortfolioDefaultProductId(
                        portfolioProductFilter !== 'Semua' ? portfolioProductFilter : products[0]?.id
                      );
                      setPortfolioModalOpen(true);
                    }}
                    className="mt-3 text-xs font-medium text-[#1B3B36] hover:underline cursor-pointer"
                  >
                    Unggah foto pemasangan pertama
                  </button>
                </div>
              ) : (
                <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {filteredPortfolio.map((item, idx) => (
                    <article
                      key={item.id}
                      className="group bg-white border border-[#E4E6E3] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <button
                        type="button"
                        onClick={() => setPortfolioLightboxIdx(idx)}
                        className="block w-full aspect-[4/3] overflow-hidden bg-[#ECEEEB] cursor-pointer text-left"
                      >
                        <SafeImage
                          src={item.imageUrl}
                          alt={item.title}
                          fallbackVariant="roller"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </button>

                      <div className="p-5 flex-1 flex flex-col">
                        <div className="flex items-center gap-2 text-xs text-[#52585C]">
                          <span>{productNameById[item.productId] || 'Produk Interior'}</span>
                          {item.location && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{item.location}</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1.5 text-base font-semibold text-[#181A1B]">
                          {item.title}
                        </h3>
                        {item.clientName && (
                          <p className="mt-0.5 text-xs text-[#52585C]">
                            {item.clientName} {item.year ? `(${item.year})` : ''}
                          </p>
                        )}
                        {item.fabricUsed && (
                          <p className="mt-2.5 text-xs font-mono text-[#1B3B36]">
                            {item.fabricUsed}
                          </p>
                        )}
                        {item.caption && (
                          <p className="mt-2 text-xs text-[#52585C] leading-relaxed line-clamp-2">
                            {item.caption}
                          </p>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Section 5: Tentang Harmony Interior */}
            <section id="tentang" className="border-t border-[#E4E6E3] bg-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                  <div className="lg:col-span-5">
                    <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#181A1B] text-balance">
                      Standar Pengerjaan Harmony Interior
                    </h2>
                    <p className="mt-3 text-sm text-[#52585C] leading-relaxed">
                      Setiap proyek tirai dan blinds kantor dimulai dari survei pencahayaan lapangan, pemilihan bahan sesuai orientasi matahari, hingga pemasangan presisi oleh teknisi internal kami.
                    </p>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
                    <div className="pt-4 border-t border-[#1B3B36]">
                      <div className="font-mono text-xs text-[#1B3B36]">01.</div>
                      <h3 className="mt-2 text-sm font-semibold text-[#181A1B]">
                        Survei &amp; Pengukuran Presisi
                      </h3>
                      <p className="mt-1.5 text-xs text-[#52585C] leading-relaxed">
                        Pengukuran detail tiap bentang kaca kantor beserta sampel fisik buku fabric langsung di lokasi Anda.
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#1B3B36]">
                      <div className="font-mono text-xs text-[#1B3B36]">02.</div>
                      <h3 className="mt-2 text-sm font-semibold text-[#181A1B]">
                        Bahan Standar Komersial
                      </h3>
                      <p className="mt-1.5 text-xs text-[#52585C] leading-relaxed">
                        Kain Dim Out, Semi Blackout, Blackout, dan Solar Screen bersertifikat flame retardant dan anti-UV.
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#1B3B36]">
                      <div className="font-mono text-xs text-[#1B3B36]">03.</div>
                      <h3 className="mt-2 text-sm font-semibold text-[#181A1B]">
                        Instalasi Rapi &amp; Bergaransi
                      </h3>
                      <p className="mt-1.5 text-xs text-[#52585C] leading-relaxed">
                        Pemasangan mengikuti jam operasional gedung tanpa mengganggu aktivitas kerja tim Anda.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E4E6E3] bg-[#FAFAF9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="font-display text-xl font-semibold text-[#181A1B]">
              Harmony Interior
            </div>
            <p className="mt-1 text-xs text-[#52585C]">
              Solusi Tirai, Blinds Kantor, Kasa Nyamuk Magnetic, Wallpaper &amp; Sticker Kaca.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <PWAInstallButton />
            <span className="text-xs text-[#6B7175]">
              © {new Date().getFullYear()} Harmony Interior
            </span>
          </div>
        </div>
      </footer>

      {/* Portfolio Lightbox */}
      {activePortfolioLightbox && portfolioLightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPortfolioLightboxIdx(null)}
        >
          <div
            className="relative w-full max-w-4xl bg-[#141716] rounded-lg overflow-hidden border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPortfolioLightboxIdx(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-md bg-black/60 text-white hover:bg-black/80 cursor-pointer"
              aria-label="Tutup lightbox"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative aspect-[16/10] bg-black flex items-center justify-center">
              <SafeImage
                src={activePortfolioLightbox.imageUrl}
                alt={activePortfolioLightbox.title}
                fallbackVariant="roller"
                className="w-full h-full object-contain"
              />
              {filteredPortfolio.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPortfolioLightboxIdx(
                        (portfolioLightboxIdx - 1 + filteredPortfolio.length) %
                          filteredPortfolio.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-md bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                    aria-label="Foto sebelumnya"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPortfolioLightboxIdx((portfolioLightboxIdx + 1) % filteredPortfolio.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-md bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                    aria-label="Foto berikutnya"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-5 text-white">
              <div className="flex items-center justify-between gap-2 text-xs text-white/70">
                <span>
                  {[
                    productNameById[activePortfolioLightbox.productId],
                    activePortfolioLightbox.clientName,
                    activePortfolioLightbox.location,
                    activePortfolioLightbox.year,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <span className="font-mono tabular-nums">
                  {portfolioLightboxIdx + 1} / {filteredPortfolio.length}
                </span>
              </div>
              <h3 className="mt-1 font-display text-2xl font-medium text-white">
                {activePortfolioLightbox.title}
              </h3>
              {activePortfolioLightbox.fabricUsed && (
                <p className="mt-1 text-xs font-mono text-[#C4A882]">
                  Bahan: {activePortfolioLightbox.fabricUsed}
                </p>
              )}
              {activePortfolioLightbox.caption && (
                <p className="mt-2 text-sm text-white/80 leading-relaxed">
                  {activePortfolioLightbox.caption}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals & Drawers */}
      <ProductFormModal
        isOpen={productModalOpen}
        editingProduct={editingProduct}
        isAdmin={isAdmin}
        onSignInAdmin={handleAdminSignIn}
        onClose={() => {
          setProductModalOpen(false);
          setEditingProduct(null);
        }}
        onSubmit={handleSaveProduct}
      />

      <FabricFormModal
        isOpen={fabricModalOpen}
        editingFabric={editingFabric}
        productNames={products.map((p) => p.name)}
        isAdmin={isAdmin}
        onSignInAdmin={handleAdminSignIn}
        onClose={() => {
          setFabricModalOpen(false);
          setEditingFabric(null);
        }}
        onSubmit={handleSaveFabric}
      />

      <PortfolioPhotoModal
        isOpen={portfolioModalOpen}
        products={products}
        defaultProductId={portfolioDefaultProductId}
        isAdmin={isAdmin}
        onSignInAdmin={handleAdminSignIn}
        onClose={() => setPortfolioModalOpen(false)}
        onSubmit={handleSavePortfolioPhoto}
      />

      <FabricDetailDrawer
        fabric={selectedFabric}
        isAdmin={isAdmin}
        onClose={() => setSelectedFabric(null)}
        onEdit={(fab) => {
          setSelectedFabric(null);
          setEditingFabric(fab);
          setFabricModalOpen(true);
        }}
        onDelete={(fab) => void handleDeleteFabric(fab)}
      />

      <OfflineIndicator />
    </div>
  );
}
