import sys

with open(r'c:\civic__careee\app\complaint-details.tsx', encoding='utf-8') as f:
    lines = f.readlines()

replacement = [
    '          {/* Resolution Feedback */}\n',
    "          {complaint && complaint.status === 'RESOLVED' && (\n",
    '            <View style={styles.feedbackContainer}>\n',
    "              <Text style={styles.sectionTitle}>{t('ResolutionFeedback')}</Text>\n",
    '              {/* Rating Stars */}\n',
    '              <View style={styles.ratingRow}>\n',
    '                {[1,2,3,4,5].map(num => (\n',
    '                  <TouchableOpacity key={num} onPress={() => setRating(num)} activeOpacity={0.7}>\n',
    '                    <Star size={24} color={num <= rating ? Colors.primary : Colors.secondaryText} />\n',
    '                  </TouchableOpacity>\n',
    '                ))}\n',
    '              </View>\n',
    '              {/* Result Selector */}\n',
    '              <View style={styles.resultRow}>\n',
    "                {(['yes','partially','no'] as const).map(val => (\n",
    '                  <TouchableOpacity\n',
    '                    key={val}\n',
    '                    onPress={() => setResult(val)}\n',
    "                    style={[styles.resultChip, result === val && {backgroundColor: Colors.primary}]}\n",
    '                    activeOpacity={0.7}\n',
    '                  >\n',
    "                    <Text style={[styles.resultChipText, result === val && {color:'#fff'}]}>\n",
    '                      {val.charAt(0).toUpperCase() + val.slice(1)}\n',
    '                    </Text>\n',
    '                  </TouchableOpacity>\n',
    '                ))}\n',
    '              </View>\n',
    '              {/* Optional comment */}\n',
    '              <TextInput\n',
    "                placeholder={t('AdditionalComments')}\n",
    '                value={comment}\n',
    '                onChangeText={setComment}\n',
    '                multiline\n',
    '                style={styles.commentInput}\n',
    '              />\n',
    '              {feedbackError ? <Text style={styles.errorText}>{feedbackError}</Text> : null}\n',
    '              <TouchableOpacity\n',
    "                style={[styles.submitBtn, {backgroundColor: Colors.success}]}\n",
    '                onPress={submitFeedback}\n',
    '                disabled={feedbackLoading}\n',
    '                activeOpacity={0.8}\n',
    '              >\n',
    '                {feedbackLoading\n',
    '                  ? <ActivityIndicator color="#fff" />\n',
    "                  : <Text style={styles.submitBtnText}>{t('SubmitFeedback')}</Text>\n",
    '                }\n',
    '              </TouchableOpacity>\n',
    '            </View>\n',
    '          )}\n',
    '\n',
    '          {/* Administrator Panel Controls */}\n',
]

# Lines 404-406 are 0-indexed 403-405
# Line 403 (idx 403): stray '{'
# Line 404 (idx 404): blank
# Line 405 (idx 405): '{/* Administrator Panel Controls */}}'
new_lines = lines[:403] + replacement + lines[406:]

with open(r'c:\civic__careee\app\complaint-details.tsx', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print(f'Done. Old={len(lines)} New={len(new_lines)}')
