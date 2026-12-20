import { CarCard } from '../components/CarCard/CarCard'
import { SidebarFilter } from '../components/SidebarFilter/SidebarFilter'
import { Modal } from '../components/ui/Modal'
import { useAuth } from '../hooks/useAuth'
import { useCars } from '../hooks/useCars'
import styles from './CatalogPage.module.css'

export function CatalogPage() {
  const { isAuth, isAdmin } = useAuth()
  const {
    filteredCars,
    isLoading,
    error,
    searchTerm,
    setSearchTerm,
    selectedDept,
    setSelectedDept,
    selectedFuel,
    setSelectedFuel,
    minYear,
    setMinYear,
    maxYear,
    setMaxYear,
    onlyFavorites,
    setOnlyFavorites,
    sort,
    setSort,
    page,
    setPage,
    total,
    totalPages,
    selectedCar,
    setSelectedCar,
    toggleFavorite,
    deleteCar,
    resetFilters,
    refetch,
  } = useCars()

  return (
    <main className={styles.main}>
      <div className={styles.searchWrapper}>
        <input
          type="text"
          placeholder="Пошук за прізвищем або маркою..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={styles.searchInput}
        />
        <select
          aria-label="Сортування"
          value={sort}
          onChange={(e) => setSort?.(e.target.value)}
          className={styles.sortSelect}
        >
          <option value="newest">Найновіші</option>
          <option value="year_desc">Рік: спочатку нові</option>
          <option value="year_asc">Рік: спочатку старі</option>
          <option value="brand_asc">Марка: А–Я</option>
        </select>
      </div>

      <div className={styles.layout}>
        <SidebarFilter
          isAuth={isAuth}
          selectedDepartment={selectedDept}
          onSelectDepartment={setSelectedDept}
          selectedFuel={selectedFuel}
          onSelectFuel={setSelectedFuel}
          minYear={minYear}
          onMinYearChange={setMinYear}
          maxYear={maxYear}
          onMaxYearChange={setMaxYear}
          onlyFavorites={onlyFavorites}
          onToggleFavorites={setOnlyFavorites}
          onReset={resetFilters}
        />

        <section className={styles.cardsGrid}>
          {isLoading && (
            <div className={styles.loadingGrid}>
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className={styles.skeletonCard}>
                  <div className={styles.skeletonImage} />
                  <div className={styles.skeletonContent}>
                    <div className={styles.skeletonLineTitle} />
                    <div className={styles.skeletonLineSub} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && error && (
            <div className={styles.errorContainer}>
              <div className={styles.errorIcon}>⚠️</div>
              <h3 className={styles.errorTitle}>Помилка завантаження</h3>
              <p className={styles.errorText}>{error}</p>
              <button type="button" onClick={refetch} className={styles.retryBtn}>
                Спробувати знову
              </button>
            </div>
          )}

          {!isLoading &&
            !error &&
            filteredCars.length > 0 &&
            filteredCars.map((car) => (
              <CarCard
                key={car.id}
                car={car}
                showFavorite={isAuth}
                onToggleFavorite={toggleFavorite}
                onDelete={isAdmin ? deleteCar : undefined}
                onClick={setSelectedCar}
              />
            ))}

          {!isLoading && !error && filteredCars.length === 0 && (
            <div className={styles.emptyState}>
              <p>Автомобілів за заданими параметрами не знайдено</p>
              {(searchTerm ||
                selectedDept ||
                selectedFuel ||
                minYear ||
                maxYear ||
                onlyFavorites) && (
                <button type="button" onClick={resetFilters} className={styles.resetBtn}>
                  Скинути всі фільтри
                </button>
              )}
            </div>
          )}

          {!isLoading && !error && totalPages > 1 && (
            <div className={styles.pagination} aria-label="Пагінація">
              <button
                type="button"
                className={styles.pageBtn}
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                ← Попередня
              </button>
              <span className={styles.pageInfo}>
                Сторінка {page} з {totalPages} ({total})
              </span>
              <button
                type="button"
                className={styles.pageBtn}
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Наступна →
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Car Details Modal */}
      <Modal
        isOpen={Boolean(selectedCar)}
        onClose={() => setSelectedCar(null)}
        title={selectedCar ? `${selectedCar.brand} ${selectedCar.model} (${selectedCar.year})` : ''}
      >
        {selectedCar &&
          (() => {
            const rawFuel =
              selectedCar.fuel || selectedCar.fuel_type || selectedCar.engine || 'Бензин'
            const modalFuel =
              rawFuel
                .replace(/\s*\(.*?\)/g, '')
                .replace(/\d+\s*к\.с\.?/gi, '')
                .trim() || 'Бензин'

            let modalVolume = (selectedCar.engineVolume || selectedCar.engine_volume || '').trim()
            if (!modalVolume && selectedCar.engine && selectedCar.engine.includes('(')) {
              const match = selectedCar.engine.match(/\(([^,)]+)/)
              if (match) modalVolume = match[1].trim()
            }
            modalVolume = modalVolume
              .replace(/,\s*\d+\s*к\.с\.?/gi, '')
              .replace(/\d+\s*к\.с\.?/gi, '')
              .trim()

            const hasNotes = Boolean(selectedCar.notes && selectedCar.notes.trim() !== '')

            return (
              <div className={styles.modalDetails}>
                <div className={styles.modalImage}>
                  {selectedCar.imageUrl || selectedCar.image ? (
                    <img
                      src={selectedCar.imageUrl || selectedCar.image}
                      alt={`${selectedCar.brand} ${selectedCar.model}`}
                      className={styles.modalImg}
                    />
                  ) : (
                    <span>{selectedCar.imageText || `[ Фото ${selectedCar.brand} ]`}</span>
                  )}
                </div>

                <div className={styles.detailsGrid}>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Власник</span>
                    <span className={styles.detailValue}>
                      {selectedCar.owner || selectedCar.teacher_name}
                    </span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Кафедра</span>
                    <span className={styles.detailValue}>
                      {selectedCar.faculty || selectedCar.department}
                    </span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Рік випуску</span>
                    <span className={styles.detailValue}>{selectedCar.year} р.</span>
                  </div>
                  <div className={styles.detailItem}>
                    <span className={styles.detailLabel}>Тип палива</span>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                      <span className={styles.detailValue}>{modalFuel}</span>
                      {modalVolume && (
                        <span style={{ fontSize: '0.8125rem', color: '#64748b', fontWeight: 500 }}>
                          {modalVolume}
                        </span>
                      )}
                    </div>
                  </div>
                  {hasNotes && (
                    <div className={`${styles.detailItem} ${styles.detailFull}`}>
                      <span className={styles.detailLabel}>Нотатки та деталі</span>
                      <div className={styles.notesBox}>{selectedCar.notes.trim()}</div>
                    </div>
                  )}
                </div>

                <div className={styles.modalActions}>
                  {isAuth ? (
                    <button
                      type="button"
                      onClick={() => toggleFavorite(selectedCar.id)}
                      className={`${styles.favBtn} ${selectedCar.favorite ? styles.favActive : ''}`}
                    >
                      <span>{selectedCar.favorite ? '♥ В обраному' : '♡ Додати в обране'}</span>
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedCar(null)}
                    className={styles.closeModalBtn}
                  >
                    Закрити
                  </button>
                </div>
              </div>
            )
          })()}
      </Modal>
    </main>
  )
}
